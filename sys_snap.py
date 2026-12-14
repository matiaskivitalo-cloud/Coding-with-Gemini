"""Windows hardware and network snapshot CLI tool.

Collects:
1. CPU model, core/thread count, and current load.
2. GPU name, driver version, and VRAM capacity (64-bit registry fallback for >4 GB GPUs).
3. Total/used/free RAM and fixed local drive (C:\\ and data drives) free space.
4. Active network adapter IPv4 address, default gateway, and ping latency to 1.1.1.1.
"""

from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
import json
import re
import socket
import subprocess
import sys
from typing import Any, Callable, Sequence

DEFAULT_PING_TARGET = "1.1.1.1"
GIB = 1024**3
TIB = 1024**4

CommandRunner = Callable[[Sequence[str], int], str]

PING_AVG_RE = re.compile(r"Average\s*=\s*(\d+(?:\.\d+)?)\s*ms", re.IGNORECASE)
PING_REPLY_RE = re.compile(r"time\s*([=<])\s*(\d+(?:\.\d+)?)\s*ms", re.IGNORECASE)

CPU_PS_SCRIPT = (
    "Get-CimInstance Win32_Processor | "
    "Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, LoadPercentage | "
    "ConvertTo-Json -Compress"
)

GPU_PS_SCRIPT = (
    "$reg = @{}; "
    "Get-ItemProperty 'HKLM:\\SYSTEM\\ControlSet001\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}\\00*' "
    "-ErrorAction SilentlyContinue | ForEach-Object { "
    "if ($_.DriverDesc -and $_.'HardwareInformation.qwMemorySize') { "
    "$reg[$_.DriverDesc] = [int64]$_.'HardwareInformation.qwMemorySize' } }; "
    "Get-CimInstance Win32_VideoController | ForEach-Object { "
    "$vram = if ($reg.ContainsKey($_.Name)) { $reg[$_.Name] } else { [int64]$_.AdapterRAM }; "
    "[PSCustomObject]@{ Name = $_.Name; DriverVersion = $_.DriverVersion; VramBytes = $vram } "
    "} | ConvertTo-Json -Compress"
)

RAM_PS_SCRIPT = (
    "Get-CimInstance Win32_OperatingSystem | "
    "Select-Object TotalVisibleMemorySize, FreePhysicalMemory | "
    "ConvertTo-Json -Compress"
)

DRIVES_PS_SCRIPT = (
    "Get-CimInstance Win32_LogicalDisk -Filter \"DriveType=3\" | "
    "Select-Object DeviceID, VolumeName, Size, FreeSpace | "
    "ConvertTo-Json -Compress"
)

NET_PS_SCRIPT = (
    "Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null } | "
    "Select-Object InterfaceAlias, "
    "@{N='IPv4';E={($_.IPv4Address | Select-Object -First 1).IPAddress}}, "
    "@{N='Gateway';E={($_.IPv4DefaultGateway | Select-Object -First 1).NextHop}} | "
    "ConvertTo-Json -Compress"
)


@dataclass(frozen=True)
class CpuInfo:
    model: str
    physical_cores: int | None
    logical_threads: int | None
    load_percent: float | None


@dataclass(frozen=True)
class GpuInfo:
    name: str
    driver_version: str | None
    vram_bytes: int | None


@dataclass(frozen=True)
class RamInfo:
    total_bytes: int
    used_bytes: int
    free_bytes: int


@dataclass(frozen=True)
class DriveInfo:
    mount: str
    label: str | None
    total_bytes: int
    used_bytes: int
    free_bytes: int


@dataclass(frozen=True)
class NetworkInfo:
    adapter: str | None
    ipv4: str | None
    gateway: str | None
    ping_target: str
    ping_latency_ms: float | None


@dataclass(frozen=True)
class SystemSnapshot:
    hostname: str
    collected_at: str
    cpu: CpuInfo
    gpus: list[GpuInfo]
    ram: RamInfo
    drives: list[DriveInfo]
    network: NetworkInfo


def default_command_runner(args: Sequence[str], timeout: int = 15) -> str:
    """Execute a system command and return stdout (raising RuntimeError on failure)."""
    completed = subprocess.run(
        list(args),
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )
    if completed.returncode != 0 and not completed.stdout.strip():
        err = completed.stderr.strip() or f"exit code {completed.returncode}"
        raise RuntimeError(f"Command failed ({args[0]}): {err}")
    return completed.stdout


def _run_powershell_json(script: str, runner: CommandRunner, timeout: int = 15) -> Any:
    raw = runner(["powershell", "-NoProfile", "-Command", script], timeout).strip()
    if not raw:
        return None
    return json.loads(raw)


def _as_list(data: Any) -> list[dict[str, Any]]:
    if data is None:
        return []
    if isinstance(data, list):
        return [item for item in data if isinstance(item, dict)]
    if isinstance(data, dict):
        return [data]
    return []


def _to_int(value: Any) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _to_float(value: Any) -> float | None:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def collect_cpu(runner: CommandRunner) -> CpuInfo:
    items = _as_list(_run_powershell_json(CPU_PS_SCRIPT, runner))
    if not items:
        return CpuInfo(model="Unknown", physical_cores=None, logical_threads=None, load_percent=None)

    first = items[0]
    model = str(first.get("Name") or "Unknown").strip()
    cores = sum(_to_int(item.get("NumberOfCores")) or 0 for item in items) or None
    threads = sum(_to_int(item.get("NumberOfLogicalProcessors")) or 0 for item in items) or None
    loads = [
        val for item in items if (val := _to_float(item.get("LoadPercentage"))) is not None
    ]
    avg_load = round(sum(loads) / len(loads), 1) if loads else None
    return CpuInfo(
        model=model,
        physical_cores=cores,
        logical_threads=threads,
        load_percent=avg_load,
    )


def collect_gpus(runner: CommandRunner) -> list[GpuInfo]:
    items = _as_list(_run_powershell_json(GPU_PS_SCRIPT, runner))
    gpus: list[GpuInfo] = []
    for item in items:
        name = str(item.get("Name") or "Unknown").strip()
        driver = str(item.get("DriverVersion")).strip() if item.get("DriverVersion") else None
        vram = _to_int(item.get("VramBytes"))
        if vram is None:
            vram = _to_int(item.get("AdapterRAM"))
        gpus.append(GpuInfo(name=name, driver_version=driver, vram_bytes=vram))
    return gpus


def collect_ram(runner: CommandRunner) -> RamInfo:
    items = _as_list(_run_powershell_json(RAM_PS_SCRIPT, runner))
    if not items:
        return RamInfo(total_bytes=0, used_bytes=0, free_bytes=0)

    entry = items[0]
    total_kb = _to_int(entry.get("TotalVisibleMemorySize")) or 0
    free_kb = _to_int(entry.get("FreePhysicalMemory")) or 0
    total_bytes = total_kb * 1024
    free_bytes = free_kb * 1024
    used_bytes = max(0, total_bytes - free_bytes)
    return RamInfo(total_bytes=total_bytes, used_bytes=used_bytes, free_bytes=free_bytes)


def collect_drives(runner: CommandRunner) -> list[DriveInfo]:
    items = _as_list(_run_powershell_json(DRIVES_PS_SCRIPT, runner))
    drives: list[DriveInfo] = []
    for item in items:
        device_id = str(item.get("DeviceID") or "").strip()
        if not device_id:
            continue
        mount = device_id if device_id.endswith("\\") else f"{device_id}\\"
        label = str(item.get("VolumeName")).strip() if item.get("VolumeName") else None
        total_bytes = _to_int(item.get("Size")) or 0
        free_bytes = _to_int(item.get("FreeSpace")) or 0
        used_bytes = max(0, total_bytes - free_bytes)
        drives.append(
            DriveInfo(
                mount=mount,
                label=label,
                total_bytes=total_bytes,
                used_bytes=used_bytes,
                free_bytes=free_bytes,
            )
        )
    return sorted(drives, key=lambda d: (d.mount.upper() != "C:\\", d.mount.upper()))


def parse_ping_latency_ms(ping_output: str) -> float | None:
    """Parse average ping latency in milliseconds from Windows `ping` output."""
    avg_match = PING_AVG_RE.search(ping_output)
    if avg_match:
        return float(avg_match.group(1))

    replies: list[float] = []
    for op, value in PING_REPLY_RE.findall(ping_output):
        ms = float(value)
        replies.append(0.5 if op == "<" and ms <= 1.0 else ms)
    if replies:
        return round(sum(replies) / len(replies), 2)
    return None


def collect_network(
    runner: CommandRunner, ping_target: str = DEFAULT_PING_TARGET
) -> NetworkInfo:
    items = _as_list(_run_powershell_json(NET_PS_SCRIPT, runner))
    adapter: str | None = None
    ipv4: str | None = None
    gateway: str | None = None
    if items:
        primary = items[0]
        adapter = str(primary.get("InterfaceAlias")).strip() if primary.get("InterfaceAlias") else None
        ipv4 = str(primary.get("IPv4")).strip() if primary.get("IPv4") else None
        gateway = str(primary.get("Gateway")).strip() if primary.get("Gateway") else None

    latency_ms: float | None = None
    try:
        ping_out = runner(["ping", "-n", "4", "-w", "2000", ping_target], 15)
        latency_ms = parse_ping_latency_ms(ping_out)
    except (RuntimeError, subprocess.TimeoutExpired):
        latency_ms = None

    return NetworkInfo(
        adapter=adapter,
        ipv4=ipv4,
        gateway=gateway,
        ping_target=ping_target,
        ping_latency_ms=latency_ms,
    )


def collect_snapshot(
    runner: CommandRunner = default_command_runner,
    ping_target: str = DEFAULT_PING_TARGET,
    hostname: str | None = None,
    collected_at: str | None = None,
) -> SystemSnapshot:
    """Collect a complete hardware and network snapshot."""
    return SystemSnapshot(
        hostname=hostname or socket.gethostname(),
        collected_at=collected_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        cpu=collect_cpu(runner),
        gpus=collect_gpus(runner),
        ram=collect_ram(runner),
        drives=collect_drives(runner),
        network=collect_network(runner, ping_target=ping_target),
    )


def format_bytes(num_bytes: int | None) -> str:
    """Format byte counts cleanly in GiB or TiB."""
    if num_bytes is None:
        return "N/A"
    if num_bytes >= TIB:
        return f"{num_bytes / TIB:.2f} TiB"
    return f"{num_bytes / GIB:.2f} GiB"


def format_json(snapshot: SystemSnapshot) -> str:
    return json.dumps(asdict(snapshot), indent=2)


def format_markdown(snapshot: SystemSnapshot) -> str:
    lines: list[str] = [
        f"# System Snapshot ({snapshot.hostname})",
        f"- **Collected:** `{snapshot.collected_at}`",
        "",
        "## CPU",
        f"- **Model:** {snapshot.cpu.model}",
        (
            f"- **Cores / Threads:** "
            f"{snapshot.cpu.physical_cores if snapshot.cpu.physical_cores is not None else 'N/A'}C / "
            f"{snapshot.cpu.logical_threads if snapshot.cpu.logical_threads is not None else 'N/A'}T"
        ),
        (
            f"- **Current Load:** "
            f"{f'{snapshot.cpu.load_percent:.1f}%' if snapshot.cpu.load_percent is not None else 'N/A'}"
        ),
        "",
        "## GPU",
    ]
    if snapshot.gpus:
        lines.extend(["| Name | Driver Version | VRAM |", "| :--- | :--- | :--- |"])
        for gpu in snapshot.gpus:
            lines.append(
                f"| {gpu.name} | {gpu.driver_version or 'N/A'} | {format_bytes(gpu.vram_bytes)} |"
            )
    else:
        lines.append("- None detected")

    ram = snapshot.ram
    used_pct = f"{(ram.used_bytes / ram.total_bytes) * 100:.1f}%" if ram.total_bytes else "N/A"
    lines.extend(
        [
            "",
            "## Memory (RAM)",
            f"- **Total:** {format_bytes(ram.total_bytes)}",
            f"- **Used:** {format_bytes(ram.used_bytes)} ({used_pct})",
            f"- **Free:** {format_bytes(ram.free_bytes)}",
            "",
            "## Storage",
        ]
    )
    if snapshot.drives:
        lines.extend(
            ["| Drive | Label | Free | Used | Total |", "| :--- | :--- | :--- | :--- | :--- |"]
        )
        for drive in snapshot.drives:
            lines.append(
                f"| `{drive.mount}` | {drive.label or '-'} | "
                f"{format_bytes(drive.free_bytes)} | {format_bytes(drive.used_bytes)} | "
                f"{format_bytes(drive.total_bytes)} |"
            )
    else:
        lines.append("- None detected")

    net = snapshot.network
    ping_str = f"{net.ping_latency_ms:.1f} ms" if net.ping_latency_ms is not None else "Unreachable"
    lines.extend(
        [
            "",
            "## Network",
            f"- **Adapter:** {net.adapter or 'N/A'}",
            f"- **IPv4:** `{net.ipv4 or 'N/A'}`",
            f"- **Gateway:** `{net.gateway or 'N/A'}`",
            f"- **Ping (`{net.ping_target}`):** {ping_str}",
        ]
    )
    return "\n".join(lines)


def format_text(snapshot: SystemSnapshot) -> str:
    lines: list[str] = [
        f"Host: {snapshot.hostname} ({snapshot.collected_at})",
        (
            f"CPU: {snapshot.cpu.model} "
            f"({snapshot.cpu.physical_cores or '?'}C/{snapshot.cpu.logical_threads or '?'}T, "
            f"load: {f'{snapshot.cpu.load_percent:.1f}%' if snapshot.cpu.load_percent is not None else 'N/A'})"
        ),
    ]
    for gpu in snapshot.gpus:
        lines.append(
            f"GPU: {gpu.name} | driver {gpu.driver_version or 'N/A'} | VRAM {format_bytes(gpu.vram_bytes)}"
        )
    lines.append(
        f"RAM: total {format_bytes(snapshot.ram.total_bytes)}, "
        f"used {format_bytes(snapshot.ram.used_bytes)}, "
        f"free {format_bytes(snapshot.ram.free_bytes)}"
    )
    for drive in snapshot.drives:
        label = f" ({drive.label})" if drive.label else ""
        lines.append(
            f"Drive {drive.mount}{label}: {format_bytes(drive.free_bytes)} free / "
            f"{format_bytes(drive.total_bytes)} total"
        )
    net = snapshot.network
    ping_str = f"{net.ping_latency_ms:.1f} ms" if net.ping_latency_ms is not None else "unreachable"
    lines.append(
        f"Network: {net.adapter or 'N/A'} | IPv4 {net.ipv4 or 'N/A'} | "
        f"GW {net.gateway or 'N/A'} | ping {net.ping_target}: {ping_str}"
    )
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Collect a hardware and network snapshot on Windows."
    )
    group = parser.add_mutually_exclusive_group()
    group.add_argument(
        "--json",
        action="store_true",
        help="Output snapshot as JSON.",
    )
    group.add_argument(
        "--markdown",
        action="store_true",
        help="Output snapshot as Markdown.",
    )
    parser.add_argument(
        "--ping-target",
        default=DEFAULT_PING_TARGET,
        help=f"Host to ping for latency measurement (default: {DEFAULT_PING_TARGET}).",
    )
    return parser


def main(
    argv: Sequence[str] | None = None,
    runner: CommandRunner = default_command_runner,
) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        snapshot = collect_snapshot(runner=runner, ping_target=args.ping_target)
    except (RuntimeError, ValueError, json.JSONDecodeError) as exc:
        print(f"Error collecting system snapshot: {exc}", file=sys.stderr)
        return 1

    if args.json:
        print(format_json(snapshot))
    elif args.markdown:
        print(format_markdown(snapshot))
    else:
        print(format_text(snapshot))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

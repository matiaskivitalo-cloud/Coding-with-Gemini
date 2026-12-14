from __future__ import annotations

import json
from typing import Sequence

import pytest

import sys_snap


def make_mock_runner(
    *,
    cpu_json: str | None = None,
    gpu_json: str | None = None,
    ram_json: str | None = None,
    drives_json: str | None = None,
    net_json: str | None = None,
    ping_out: str | None = None,
    ping_error: bool = False,
) -> sys_snap.CommandRunner:
    default_cpu = json.dumps(
        {
            "Name": "AMD Ryzen 7 9700X 8-Core Processor",
            "NumberOfCores": 8,
            "NumberOfLogicalProcessors": 16,
            "LoadPercentage": 14,
        }
    )
    default_gpu = json.dumps(
        [
            {
                "Name": "AMD Radeon RX 9070 XT",
                "DriverVersion": "32.0.13031.3015",
                "VramBytes": 16 * sys_snap.GIB,
            },
            {
                "Name": "AMD Radeon(TM) Graphics",
                "DriverVersion": "32.0.13031.3015",
                "VramBytes": 512 * 1024 * 1024,
            },
        ]
    )
    default_ram = json.dumps(
        {
            "TotalVisibleMemorySize": 32 * 1024 * 1024,  # 32 GiB in KiB
            "FreePhysicalMemory": 20 * 1024 * 1024,  # 20 GiB in KiB
        }
    )
    default_drives = json.dumps(
        [
            {
                "DeviceID": "D:",
                "VolumeName": "Data",
                "Size": 4 * sys_snap.TIB,
                "FreeSpace": 3 * sys_snap.TIB,
            },
            {
                "DeviceID": "C:",
                "VolumeName": "OS",
                "Size": 2 * sys_snap.TIB,
                "FreeSpace": 1 * sys_snap.TIB,
            },
        ]
    )
    default_net = json.dumps(
        {
            "InterfaceAlias": "Ethernet",
            "IPv4": "192.168.1.50",
            "Gateway": "192.168.1.1",
        }
    )
    default_ping = (
        "Pinging 1.1.1.1 with 32 bytes of data:\n"
        "Reply from 1.1.1.1: bytes=32 time=11ms TTL=58\n"
        "Reply from 1.1.1.1: bytes=32 time=12ms TTL=58\n"
        "Approximate round trip times in milli-seconds:\n"
        "    Minimum = 11ms, Maximum = 12ms, Average = 11ms\n"
    )

    def runner(args: Sequence[str], timeout: int = 15) -> str:
        if args[0] == "ping":
            if ping_error:
                raise RuntimeError("Request timed out")
            return ping_out if ping_out is not None else default_ping

        script = args[-1]
        if "Win32_Processor" in script:
            return cpu_json if cpu_json is not None else default_cpu
        if "Win32_VideoController" in script:
            return gpu_json if gpu_json is not None else default_gpu
        if "Win32_OperatingSystem" in script:
            return ram_json if ram_json is not None else default_ram
        if "Win32_LogicalDisk" in script:
            return drives_json if drives_json is not None else default_drives
        if "Get-NetIPConfiguration" in script:
            return net_json if net_json is not None else default_net
        raise AssertionError(f"Unexpected command: {args}")

    return runner


def test_collect_snapshot_parses_all_sections() -> None:
    snapshot = sys_snap.collect_snapshot(
        runner=make_mock_runner(),
        hostname="DESKTOP-TEST",
        collected_at="2026-12-14T13:00:00Z",
    )

    assert snapshot.hostname == "DESKTOP-TEST"
    assert snapshot.cpu.model == "AMD Ryzen 7 9700X 8-Core Processor"
    assert snapshot.cpu.physical_cores == 8
    assert snapshot.cpu.logical_threads == 16
    assert snapshot.cpu.load_percent == 14.0

    assert len(snapshot.gpus) == 2
    assert snapshot.gpus[0].name == "AMD Radeon RX 9070 XT"
    assert snapshot.gpus[0].vram_bytes == 16 * sys_snap.GIB

    assert snapshot.ram.total_bytes == 32 * sys_snap.GIB
    assert snapshot.ram.used_bytes == 12 * sys_snap.GIB
    assert snapshot.ram.free_bytes == 20 * sys_snap.GIB

    # C:\ should always be sorted first.
    assert [d.mount for d in snapshot.drives] == ["C:\\", "D:\\"]
    assert snapshot.drives[0].free_bytes == 1 * sys_snap.TIB

    assert snapshot.network.adapter == "Ethernet"
    assert snapshot.network.ipv4 == "192.168.1.50"
    assert snapshot.network.gateway == "192.168.1.1"
    assert snapshot.network.ping_latency_ms == 11.0


def test_cli_json_output(capsys: pytest.CaptureFixture[str]) -> None:
    code = sys_snap.main(["--json"], runner=make_mock_runner())
    assert code == 0

    payload = json.loads(capsys.readouterr().out)
    assert payload["cpu"]["physical_cores"] == 8
    assert payload["gpus"][0]["name"] == "AMD Radeon RX 9070 XT"
    assert payload["network"]["ipv4"] == "192.168.1.50"
    assert payload["network"]["ping_latency_ms"] == 11.0


def test_cli_markdown_output(capsys: pytest.CaptureFixture[str]) -> None:
    code = sys_snap.main(["--markdown"], runner=make_mock_runner())
    assert code == 0

    output = capsys.readouterr().out
    assert "## CPU" in output
    assert "AMD Ryzen 7 9700X 8-Core Processor" in output
    assert "8C / 16T" in output
    assert "| AMD Radeon RX 9070 XT | 32.0.13031.3015 | 16.00 GiB |" in output
    assert "| `C:\\` | OS | 1.00 TiB | 1.00 TiB | 2.00 TiB |" in output
    assert "**Ping (`1.1.1.1`):** 11.0 ms" in output


def test_cli_default_text_output(capsys: pytest.CaptureFixture[str]) -> None:
    code = sys_snap.main([], runner=make_mock_runner())
    assert code == 0

    output = capsys.readouterr().out
    assert "CPU: AMD Ryzen 7 9700X 8-Core Processor" in output
    assert "GPU: AMD Radeon RX 9070 XT" in output
    assert "Drive C:\\ (OS):" in output
    assert "Network: Ethernet" in output


def test_ping_parser_handles_sub_ms_and_unreachable() -> None:
    sub_ms_output = (
        "Reply from 1.1.1.1: bytes=32 time<1ms TTL=58\n"
        "Reply from 1.1.1.1: bytes=32 time=2ms TTL=58\n"
    )
    assert sys_snap.parse_ping_latency_ms(sub_ms_output) == 1.25
    assert sys_snap.parse_ping_latency_ms("Request timed out.") is None

    snapshot = sys_snap.collect_snapshot(runner=make_mock_runner(ping_error=True))
    assert snapshot.network.ping_latency_ms is None
    assert "Unreachable" in sys_snap.format_markdown(snapshot)


def test_cli_returns_nonzero_on_command_failure(capsys: pytest.CaptureFixture[str]) -> None:
    def failing_runner(args: Sequence[str], timeout: int = 15) -> str:
        raise RuntimeError("CIM unavailable")

    code = sys_snap.main(["--json"], runner=failing_runner)
    assert code == 1
    assert "CIM unavailable" in capsys.readouterr().err

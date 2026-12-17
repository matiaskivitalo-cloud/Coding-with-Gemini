import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Timer;
import Toybox.WatchUi;

class BacView extends WatchUi.View {
    private var _btnX as Number = 112;
    private var _btnY as Number = 300;
    private var _btnW as Number = 192;
    private var _btnH as Number = 50;
    private var _refreshTimer as Timer.Timer? = null;

    function initialize() {
        View.initialize();
    }

    function onLayout(dc as Graphics.Dc) as Void {
        updateButtonBounds(dc);
    }

    private function updateButtonBounds(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        _btnW = (w * 0.46f).toNumber();
        _btnH = (h * 0.12f).toNumber();
        _btnX = (w - _btnW) / 2;
        _btnY = (h * 0.78f).toNumber() - _btnH / 2;
    }

    function isPointInResetButton(x as Number, y as Number) as Boolean {
        return (x >= _btnX && x <= (_btnX + _btnW) && y >= _btnY && y <= (_btnY + _btnH));
    }

    function onShow() as Void {
        stopRefreshTimer();
        var timer = new Timer.Timer();
        _refreshTimer = timer;
        timer.start(method(:onRefreshTick), 15000, true);
    }

    function onHide() as Void {
        stopRefreshTimer();
    }

    function onRefreshTick() as Void {
        WatchUi.requestUpdate();
    }

    private function stopRefreshTimer() as Void {
        if (_refreshTimer != null) {
            _refreshTimer.stop();
            _refreshTimer = null;
        }
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        updateButtonBounds(dc);
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;

        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var count = DrinkStorage.getDrinkCount();
        var bac = BacCalculator.calculateBac();
        var bacColor = BacCalculator.getBacColor(bac);
        var elapsed = BacCalculator.getElapsedText();

        // Top label
        dc.setColor(0x8899AA, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.11f).toNumber(), Graphics.FONT_XTINY, "EST. BAC", Graphics.TEXT_JUSTIFY_CENTER);

        // Color-coded BAC readout
        dc.setColor(bacColor, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.27f).toNumber(), Graphics.FONT_NUMBER_HOT, BacCalculator.formatBac(bac), Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);

        // Drink count
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.45f).toNumber(), Graphics.FONT_SMALL, "Drinks: " + count.toString(), Graphics.TEXT_JUSTIFY_CENTER);

        // Elapsed time since first drink
        var elapsedLabel = (count > 0) ? ("Since 1st: " + elapsed) : elapsed;
        dc.setColor(0xAABBCC, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.55f).toNumber(), Graphics.FONT_TINY, elapsedLabel, Graphics.TEXT_JUSTIFY_CENTER);

        // Subtle disclaimer
        dc.setColor(0x667788, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.64f).toNumber(), Graphics.FONT_XTINY, "Estimate only", Graphics.TEXT_JUSTIFY_CENTER);

        // Red Reset pill button
        dc.setColor(0xCC1133, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(_btnX, _btnY, _btnW, _btnH, _btnH / 2);
        dc.setColor(0xFF5566, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        dc.drawRoundedRectangle(_btnX, _btnY, _btnW, _btnH, _btnH / 2);
        dc.setPenWidth(1);

        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, _btnY + _btnH / 2, Graphics.FONT_SMALL, "Reset", Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);

        // Subtle 2-dot page indicator
        var dotY = (h * 0.93f).toNumber();
        dc.setColor(0x445566, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx - 10, dotY, 4);
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx + 10, dotY, 4);
    }
}

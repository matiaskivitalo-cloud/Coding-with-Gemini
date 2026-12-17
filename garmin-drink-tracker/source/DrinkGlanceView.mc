import Toybox.Graphics;
import Toybox.Lang;
import Toybox.WatchUi;

(:glance)
class DrinkGlanceView extends WatchUi.GlanceView {

    function initialize() {
        GlanceView.initialize();
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();

        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var count = DrinkStorage.getDrinkCount();
        var bac = BacCalculator.calculateBac();
        var bacColor = BacCalculator.getBacColor(bac);

        // Left accent pill colored by current BAC
        dc.setColor(bacColor, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(0, (h * 0.18f).toNumber(), 6, (h * 0.64f).toNumber(), 3);

        // Top line: App title
        dc.setColor(0x00E5FF, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            14,
            (h * 0.14f).toNumber(),
            Graphics.FONT_XTINY,
            "DRINK TRACKER",
            Graphics.TEXT_JUSTIFY_LEFT
        );

        // Bottom line: Drink count + estimated BAC
        var drinkLabel = count.toString() + (count == 1 ? " drink" : " drinks");
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            14,
            (h * 0.54f).toNumber(),
            Graphics.FONT_SMALL,
            drinkLabel,
            Graphics.TEXT_JUSTIFY_LEFT
        );

        dc.setColor(bacColor, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            w - 8,
            (h * 0.54f).toNumber(),
            Graphics.FONT_SMALL,
            BacCalculator.formatBac(bac),
            Graphics.TEXT_JUSTIFY_RIGHT
        );
    }
}

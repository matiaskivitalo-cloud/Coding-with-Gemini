import Toybox.Attention;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Timer;
import Toybox.WatchUi;

class MainView extends WatchUi.View {
    private const ANIM_INTERVAL_MS = 55;
    private const ANIM_TOTAL_FRAMES = 36; // ~2.0 seconds

    private var _isAnimating as Boolean = false;
    private var _animIndex as Number = 0;
    private var _phraseIndex as Number = 0;
    private var _lastAnimIndex as Number = -1;
    private var _lastPhraseIndex as Number = -1;
    private var _frameCount as Number = 0;
    private var _timer as Timer.Timer? = null;

    private var _btnCx as Number = 208;
    private var _btnCy as Number = 262;
    private var _btnRadius as Number = 83;

    function initialize() {
        View.initialize();
    }

    function onLayout(dc as Graphics.Dc) as Void {
        updateButtonBounds(dc);
    }

    private function updateButtonBounds(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        _btnCx = w / 2;
        _btnCy = (h * 0.63f).toNumber();
        _btnRadius = (w * 0.20f).toNumber();
    }

    function isPointInAddButton(x as Number, y as Number) as Boolean {
        var dx = x - _btnCx;
        var dy = y - _btnCy;
        return (dx * dx + dy * dy) <= (_btnRadius * _btnRadius);
    }

    function triggerAddDrink() as Void {
        DrinkStorage.addDrink();

        if (Attention has :vibrate) {
            Attention.vibrate([new Attention.VibeProfile(60, 80)]);
        }

        _animIndex = DrinkAnimator.pickRandomIndex(DrinkAnimator.ANIM_COUNT, _lastAnimIndex);
        _lastAnimIndex = _animIndex;

        _phraseIndex = DrinkAnimator.pickRandomIndex(DrinkAnimator.getPhraseCount(), _lastPhraseIndex);
        _lastPhraseIndex = _phraseIndex;

        stopAnimTimer();
        _frameCount = 0;
        _isAnimating = true;

        var timer = new Timer.Timer();
        _timer = timer;
        timer.start(method(:onAnimTick), ANIM_INTERVAL_MS, true);

        WatchUi.requestUpdate();
    }

    function onAnimTick() as Void {
        _frameCount++;
        if (_frameCount >= ANIM_TOTAL_FRAMES) {
            stopAnimTimer();
            _isAnimating = false;
        }
        WatchUi.requestUpdate();
    }

    private function stopAnimTimer() as Void {
        if (_timer != null) {
            _timer.stop();
            _timer = null;
        }
    }

    function onHide() as Void {
        stopAnimTimer();
        _isAnimating = false;
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        updateButtonBounds(dc);
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;

        // Pure black AMOLED background
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var count = DrinkStorage.getDrinkCount();

        if (_isAnimating) {
            // Compact counter at top during animation
            dc.setColor(0x8899AA, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.08f).toNumber(), Graphics.FONT_XTINY, "DRINKS", Graphics.TEXT_JUSTIFY_CENTER);

            dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.14f).toNumber(), Graphics.FONT_NUMBER_MILD, count.toString(), Graphics.TEXT_JUSTIFY_CENTER);

            // Center procedural vector animation
            var progress = _frameCount.toFloat() / ANIM_TOTAL_FRAMES.toFloat();
            DrinkAnimator.drawAnimation(dc, _animIndex, progress);

            // Multilingual Cheers phrase in matching vibrant color
            var phrase = DrinkAnimator.getPhrase(_phraseIndex);
            var accent = DrinkAnimator.getAnimationAccentColor(_animIndex);
            var font = Graphics.FONT_SMALL;
            if (dc.getTextWidthInPixels(phrase, font) > (w * 0.72f)) {
                font = Graphics.FONT_TINY;
            }
            dc.setColor(accent, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.79f).toNumber(), font, phrase, Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
        } else {
            // Idle state: Bold counter at top + single vibrant +1 button
            dc.setColor(0x8899AA, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.11f).toNumber(), Graphics.FONT_XTINY, "DRINKS", Graphics.TEXT_JUSTIFY_CENTER);

            dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.25f).toNumber(), Graphics.FONT_NUMBER_HOT, count.toString(), Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);

            // Outer glow ring
            dc.setColor(0x66FFEE, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(4);
            dc.drawCircle(_btnCx, _btnCy, _btnRadius + 4);
            dc.setPenWidth(1);

            // Vibrant +1 circular button
            dc.setColor(0x00D4AA, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(_btnCx, _btnCy, _btnRadius);

            dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_TRANSPARENT);
            dc.drawText(_btnCx, _btnCy, Graphics.FONT_LARGE, "+1", Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
        }

        // Subtle 2-dot page indicator
        var dotY = (h * 0.93f).toNumber();
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx - 10, dotY, 4);
        dc.setColor(0x445566, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx + 10, dotY, 4);
    }
}

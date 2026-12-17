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

    // Pill +1 button bounds (computed proportionally in updateButtonBounds)
    private var _btnX as Number = 116;
    private var _btnY as Number = 248;
    private var _btnW as Number = 184;
    private var _btnH as Number = 64;

    function initialize() {
        View.initialize();
    }

    function onLayout(dc as Graphics.Dc) as Void {
        updateButtonBounds(dc);
    }

    private function updateButtonBounds(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        _btnW = (w * 0.44f).toNumber();
        _btnH = (h * 0.155f).toNumber();
        _btnX = (w - _btnW) / 2;
        _btnY = (h * 0.675f).toNumber() - (_btnH / 2);
    }

    function isPointInAddButton(x as Number, y as Number) as Boolean {
        var pad = 12;
        return (x >= (_btnX - pad) && x <= (_btnX + _btnW + pad)
            && y >= (_btnY - pad) && y <= (_btnY + _btnH + pad));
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

    private function drawNeonSideArcs(dc as Graphics.Dc, w as Number, h as Number) as Void {
        var cx = w / 2;
        var cy = h / 2;
        var arcR = (w / 2) - 16;

        // Left cyan glow + crisp core arc (9 o'clock side: 132 deg -> 228 deg)
        dc.setColor(0x004466, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(10);
        dc.drawArc(cx, cy, arcR, Graphics.ARC_COUNTER_CLOCKWISE, 132, 228);

        dc.setColor(0x00E5FF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(4);
        dc.drawArc(cx, cy, arcR, Graphics.ARC_COUNTER_CLOCKWISE, 132, 228);

        // Right magenta glow + crisp core arc (3 o'clock side: 312 deg -> 48 deg)
        dc.setColor(0x550044, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(10);
        dc.drawArc(cx, cy, arcR, Graphics.ARC_COUNTER_CLOCKWISE, 312, 48);

        dc.setColor(0xFF22CC, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(4);
        dc.drawArc(cx, cy, arcR, Graphics.ARC_COUNTER_CLOCKWISE, 312, 48);

        dc.setPenWidth(1);
    }

    private function drawNeonPillButton(dc as Graphics.Dc) as Void {
        var r = _btnH / 2;
        var leftCx = _btnX + r;
        var rightCx = _btnX + _btnW - r;
        var midY = _btnY + r;
        var topY = _btnY;
        var botY = _btnY + _btnH;
        var spanW = rightCx - leftCx;
        var seg1End = leftCx + (spanW / 3);
        var seg2End = leftCx + ((spanW * 2) / 3);

        // Subtle outer glow
        dc.setColor(0x2A103D, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(_btnX - 4, _btnY - 4, _btnW + 8, _btnH + 8, r + 4);

        // Sleek dark glass pill interior
        dc.setColor(0x0B0F1A, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(_btnX, _btnY, _btnW, _btnH, r);

        // Cyan-to-magenta gradient pill border
        dc.setPenWidth(4);

        // Left cyan cap (90 deg -> 270 deg CCW)
        dc.setColor(0x00E5FF, Graphics.COLOR_TRANSPARENT);
        dc.drawArc(leftCx, midY, r, Graphics.ARC_COUNTER_CLOCKWISE, 90, 270);
        dc.drawLine(leftCx, topY, seg1End, topY);
        dc.drawLine(leftCx, botY, seg1End, botY);

        // Middle violet bridge
        dc.setColor(0x8844EE, Graphics.COLOR_TRANSPARENT);
        dc.drawLine(seg1End, topY, seg2End, topY);
        dc.drawLine(seg1End, botY, seg2End, botY);

        // Right magenta cap (270 deg -> 90 deg CCW)
        dc.setColor(0xFF22CC, Graphics.COLOR_TRANSPARENT);
        dc.drawArc(rightCx, midY, r, Graphics.ARC_COUNTER_CLOCKWISE, 270, 90);
        dc.drawLine(seg2End, topY, rightCx, topY);
        dc.drawLine(seg2End, botY, rightCx, botY);

        dc.setPenWidth(1);

        // Crisp centered +1 label
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(_btnX + (_btnW / 2), midY, Graphics.FONT_MEDIUM, "+1", Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        updateButtonBounds(dc);
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;

        var count = DrinkStorage.getDrinkCount();

        if (_isAnimating) {
            var progress = _frameCount.toFloat() / ANIM_TOTAL_FRAMES.toFloat();
            DrinkAnimator.drawAnimatedBackground(dc, _animIndex, progress);

            // Compact counter at top during animation (no overlap)
            var animLabelY = (h * 0.045f).toNumber();
            dc.setColor(0xCCDDEE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, animLabelY, Graphics.FONT_XTINY, "TONIGHT", Graphics.TEXT_JUSTIFY_CENTER);

            var animNumY = animLabelY + dc.getFontHeight(Graphics.FONT_XTINY) + 2;
            dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, animNumY, Graphics.FONT_NUMBER_MILD, count.toString(), Graphics.TEXT_JUSTIFY_CENTER);

            // Center procedural vector animation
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
            // Pure black AMOLED background
            dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
            dc.clear();

            // Option 5: Neon Club Scoreboard framing arcs
            drawNeonSideArcs(dc, w, h);

            // TONIGHT header + bold high-contrast counter (zero overlap)
            var idleLabelY = (h * 0.135f).toNumber();
            dc.setColor(0x99AABB, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, idleLabelY, Graphics.FONT_XTINY, "TONIGHT", Graphics.TEXT_JUSTIFY_CENTER);

            var idleNumY = idleLabelY + dc.getFontHeight(Graphics.FONT_XTINY) + (dc.getFontHeight(Graphics.FONT_NUMBER_HOT) / 2) + 4;
            dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, idleNumY, Graphics.FONT_NUMBER_HOT, count.toString(), Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);

            // Cyan-to-magenta neon pill +1 button
            drawNeonPillButton(dc);
        }

        // Subtle 2-dot page indicator
        var dotY = (h * 0.915f).toNumber();
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx - 10, dotY, 4);
        dc.setColor(0x445566, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx + 10, dotY, 4);
    }
}

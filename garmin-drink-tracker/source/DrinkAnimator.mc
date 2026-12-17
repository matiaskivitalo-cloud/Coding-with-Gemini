import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;

module DrinkAnimator {
    const ANIM_COUNT = 10;

    const CHEERS_PHRASES = [
        "Cheers!",
        "Kippis!",
        "Skål!",
        "Prost!",
        "Santé!",
        "Salud!",
        "Cin cin!",
        "Saúde!",
        "Proost!",
        "Kanpai!",
        "Geonbae!",
        "Ganbei!",
        "Na zdorovye!",
        "Na zdrowie!",
        "Yamas!",
        "Sláinte!",
        "Egészségedre!",
        "Noroc!",
        "Živeli!",
        "Şerefe!",
        "L'chaim!",
        "Mabuhay!",
        "Chok dee!",
        "Mot hai ba yo!",
        "Priekā!",
        "Į sveikatą!",
        "Terviseks!",
        "Cheers mate!"
    ] as Array<String>;

    function getPhraseCount() as Number {
        return CHEERS_PHRASES.size();
    }

    function getPhrase(index as Number) as String {
        if (index < 0 || index >= CHEERS_PHRASES.size()) {
            return "Cheers!";
        }
        return CHEERS_PHRASES[index];
    }

    function pickRandomIndex(count as Number, lastIndex as Number) as Number {
        if (count <= 1) {
            return 0;
        }
        var idx = (Math.rand() & 0x7FFFFFFF) % count;
        if (idx == lastIndex) {
            idx = (idx + 1 + ((Math.rand() & 0x7FFFFFFF) % (count - 1))) % count;
        }
        return idx;
    }

    function getAnimationAccentColor(animIndex as Number) as Number {
        switch (animIndex) {
            case 0: return 0xFFAA00; // Beer Mug
            case 1: return 0xFFFF55; // Champagne Flutes
            case 2: return 0x00FFFF; // Neon Martini
            case 3: return 0xFF5577; // Red Wine Swirl
            case 4: return 0xFF5500; // Tropical Sunset
            case 5: return 0x00FF88; // Shot Slam
            case 6: return 0xFF8800; // Whiskey Rocks
            case 7: return 0x88FF00; // Fizzy Cider Burst
            case 8: return 0x00FFCC; // Margarita Splash
            case 9: return 0xFFCC00; // Party Goblet & Confetti
            default: return 0x00FFCC;
        }
    }

    function scaleColor(hex as Number, factor as Float) as Number {
        var f = factor;
        if (f < 0.0f) {
            f = 0.0f;
        } else if (f > 1.0f) {
            f = 1.0f;
        }
        var r = (((hex >> 16) & 0xFF) * f).toNumber();
        var g = (((hex >> 8) & 0xFF) * f).toNumber();
        var b = ((hex & 0xFF) * f).toNumber();
        if (r > 255) { r = 255; }
        if (g > 255) { g = 255; }
        if (b > 255) { b = 255; }
        return (r << 16) | (g << 8) | b;
    }

    function getAnimationBgBaseColor(animIndex as Number) as Number {
        switch (animIndex) {
            case 0: return 0x4A2800; // Beer Mug
            case 1: return 0x451238; // Champagne Flutes
            case 2: return 0x0A1B4D; // Neon Martini
            case 3: return 0x44001A; // Red Wine Swirl
            case 4: return 0x4D1608; // Tropical Sunset
            case 5: return 0x002B4D; // Shot Slam
            case 6: return 0x451D00; // Whiskey Rocks
            case 7: return 0x1C3D00; // Fizzy Cider Burst
            case 8: return 0x003D33; // Margarita Splash
            case 9: return 0x2E0052; // Party Goblet & Confetti
            default: return 0x003D33;
        }
    }

    function getAnimationBgHaloColor(animIndex as Number) as Number {
        switch (animIndex) {
            case 0: return 0x7A4400; // Beer Mug
            case 1: return 0x70225A; // Champagne Flutes
            case 2: return 0x163680; // Neon Martini
            case 3: return 0x750830; // Red Wine Swirl
            case 4: return 0x802814; // Tropical Sunset
            case 5: return 0x004C80; // Shot Slam
            case 6: return 0x733500; // Whiskey Rocks
            case 7: return 0x326600; // Fizzy Cider Burst
            case 8: return 0x006B59; // Margarita Splash
            case 9: return 0x52088A; // Party Goblet & Confetti
            default: return 0x006B59;
        }
    }

    function drawAnimatedBackground(dc as Graphics.Dc, animIndex as Number, progress as Float) as Void {
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }
        var t = progress;
        if (t < 0.0f) {
            t = 0.0f;
        } else if (t > 1.0f) {
            t = 1.0f;
        }

        var env = 1.0f;
        if (t < 0.15f) {
            env = t / 0.15f;
        } else if (t > 0.75f) {
            env = (1.0f - t) / 0.25f;
        } else {
            env = 0.90f + 0.10f * Math.sin((t - 0.15f) * Math.PI * 6.0f).toFloat();
        }

        var bgColor = scaleColor(getAnimationBgBaseColor(animIndex), env);
        dc.setColor(bgColor, bgColor);
        dc.clear();

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = (h * 0.50f).toNumber();

        var haloColor = scaleColor(getAnimationBgHaloColor(animIndex), env);
        dc.setColor(haloColor, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx, cy, (w * 0.38f).toNumber());

        var ringColor = scaleColor(getAnimationAccentColor(animIndex), env * 0.85f);
        dc.setColor(ringColor, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(6);
        dc.drawCircle(cx, h / 2, (w / 2) - 4);
        dc.setPenWidth(1);
    }

    function drawAnimation(dc as Graphics.Dc, animIndex as Number, progress as Float) as Void {
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = (h * 0.49f).toNumber();
        var s = w * 0.25f;

        var t = progress;
        if (t < 0.0f) {
            t = 0.0f;
        } else if (t > 1.0f) {
            t = 1.0f;
        }

        switch (animIndex) {
            case 0:
                drawBeerMug(dc, cx, cy, s, t);
                break;
            case 1:
                drawChampagneFlutes(dc, cx, cy, s, t);
                break;
            case 2:
                drawNeonMartini(dc, cx, cy, s, t);
                break;
            case 3:
                drawRedWineSwirl(dc, cx, cy, s, t);
                break;
            case 4:
                drawTropicalSunset(dc, cx, cy, s, t);
                break;
            case 5:
                drawShotSlam(dc, cx, cy, s, t);
                break;
            case 6:
                drawWhiskeyRocks(dc, cx, cy, s, t);
                break;
            case 7:
                drawFizzyCiderBurst(dc, cx, cy, s, t);
                break;
            case 8:
                drawMargaritaSplash(dc, cx, cy, s, t);
                break;
            default:
                drawPartyGoblet(dc, cx, cy, s, t);
                break;
        }

        dc.setPenWidth(1);
    }

    function pt(x as Numeric, y as Numeric) as Graphics.Point2D {
        return [x.toNumber(), y.toNumber()] as Graphics.Point2D;
    }

    // 1. Beer Mug: Golden amber fill rising with bouncing white foam bubbles
    function drawBeerMug(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        var mugW = (s * 0.92f).toNumber();
        var mugH = (s * 1.15f).toNumber();
        var left = cx - mugW / 2 - (s * 0.08f).toNumber();
        var top = cy - mugH / 2 + (s * 0.08f).toNumber();

        // Handle
        dc.setColor(0xCCCCCC, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(4);
        dc.drawArc(left + mugW, top + mugH / 2, (s * 0.28f).toNumber(), Graphics.ARC_CLOCKWISE, 90, 270);

        // Rising amber fill
        var fillFrac = t < 0.6f ? (t / 0.6f) : 1.0f;
        var fillH = (mugH * 0.80f * fillFrac).toNumber();
        if (fillH > 2) {
            dc.setColor(0xFFAA00, Graphics.COLOR_TRANSPARENT);
            dc.fillRoundedRectangle(left + 3, top + mugH - fillH - 2, mugW - 6, fillH, 6);
        }

        // Carbonation bubbles
        dc.setColor(0xFFEE88, Graphics.COLOR_TRANSPARENT);
        for (var i = 0; i < 6; i++) {
            var bx = left + 12 + ((i * 19) % (mugW - 24));
            var bProg = (t * 1.8f + i * 0.17f);
            bProg = bProg - bProg.toNumber().toFloat();
            var by = top + mugH - 8 - (bProg * fillH).toNumber();
            if (fillH > 12) {
                dc.fillCircle(bx, by, 2 + (i % 2));
            }
        }

        // Bouncing white foam crown
        var bounce = (Math.sin(t * Math.PI * 4.0f) * s * 0.06f * (1.0f - t)).toNumber();
        var foamY = top + mugH - fillH - (s * 0.06f).toNumber() + bounce;
        if (fillFrac > 0.2f) {
            dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
            for (var j = 0; j < 4; j++) {
                var fx = left + 10 + (j * (mugW - 20)) / 3;
                dc.fillCircle(fx, foamY, (s * 0.16f).toNumber());
            }
        }

        // Mug outline
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawRoundedRectangle(left, top, mugW, mugH, 8);
    }

    // 2. Champagne Flutes: Two glasses tilting inward to clink with starburst sparkles
    function drawChampagneFlutes(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        var clinkT = t < 0.45f ? (t / 0.45f) : (1.0f - (t - 0.45f) * 0.5f);
        var spread = (s * 0.62f * (1.0f - clinkT * 0.58f));
        var tilt = clinkT * 0.24f;

        for (var side = -1; side <= 1; side += 2) {
            var gx = cx + side * spread;
            var dxTop = -side * s * 0.42f * tilt;

            // Stem & base
            dc.setColor(0xDDDDFF, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(3);
            dc.drawLine(gx.toNumber(), (cy + s * 0.15f).toNumber(), gx.toNumber(), (cy + s * 0.68f).toNumber());
            dc.drawLine((gx - s * 0.18f).toNumber(), (cy + s * 0.68f).toNumber(), (gx + s * 0.18f).toNumber(), (cy + s * 0.68f).toNumber());

            // Flute bowl + golden champagne
            var bowl = [
                pt(gx - s * 0.17f + dxTop, cy - s * 0.52f),
                pt(gx + s * 0.17f + dxTop, cy - s * 0.52f),
                pt(gx + s * 0.10f, cy + s * 0.16f),
                pt(gx - s * 0.10f, cy + s * 0.16f)
            ] as Array<Graphics.Point2D>;
            dc.setColor(0xFFFF55, Graphics.COLOR_TRANSPARENT);
            dc.fillPolygon(bowl);

            dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(2);
            dc.drawLine(bowl[0][0], bowl[0][1], bowl[3][0], bowl[3][1]);
            dc.drawLine(bowl[1][0], bowl[1][1], bowl[2][0], bowl[2][1]);
            dc.drawLine(bowl[0][0], bowl[0][1], bowl[1][0], bowl[1][1]);
        }

        // Clink starburst sparkles
        if (t >= 0.35f) {
            var spT = (t - 0.35f) / 0.65f;
            var sy = (cy - s * 0.52f).toNumber();
            for (var k = 0; k < 8; k++) {
                var ang = k * (Math.PI / 4.0f) + spT * 0.4f;
                var r1 = s * 0.12f;
                var r2 = s * (0.25f + spT * 0.55f);
                dc.setColor((k % 2 == 0) ? 0xFFFF55 : 0xFFAAFF, Graphics.COLOR_TRANSPARENT);
                dc.setPenWidth(2);
                dc.drawLine(
                    (cx + Math.cos(ang) * r1).toNumber(),
                    (sy + Math.sin(ang) * r1).toNumber(),
                    (cx + Math.cos(ang) * r2).toNumber(),
                    (sy + Math.sin(ang) * r2).toNumber()
                );
            }
        }
    }

    // 3. Neon Martini: Tilting cyan/magenta glass with green olive dropping in
    function drawNeonMartini(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        var sway = Math.sin(t * Math.PI * 3.0f) * s * 0.08f * (1.0f - t);
        var topY = cy - s * 0.35f;
        var tipY = cy + s * 0.18f;

        // Magenta cocktail fill
        var liquid = [
            pt(cx - s * 0.48f + sway, topY + s * 0.10f),
            pt(cx + s * 0.48f + sway, topY + s * 0.10f),
            pt(cx.toFloat(), tipY)
        ] as Array<Graphics.Point2D>;
        dc.setColor(0xFF00AA, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(liquid);

        // Cyan glass outline & stem
        dc.setColor(0x00FFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawLine((cx - s * 0.62f + sway).toNumber(), topY.toNumber(), (cx + s * 0.62f + sway).toNumber(), topY.toNumber());
        dc.drawLine((cx - s * 0.62f + sway).toNumber(), topY.toNumber(), cx, tipY.toNumber());
        dc.drawLine((cx + s * 0.62f + sway).toNumber(), topY.toNumber(), cx, tipY.toNumber());
        dc.drawLine(cx, tipY.toNumber(), cx, (cy + s * 0.68f).toNumber());
        dc.drawLine((cx - s * 0.28f).toNumber(), (cy + s * 0.68f).toNumber(), (cx + s * 0.28f).toNumber(), (cy + s * 0.68f).toNumber());

        // Dropping green olive
        var dropT = t < 0.5f ? (t / 0.5f) : 1.0f;
        var oliveY = (topY - s * 0.45f) + dropT * (s * 0.48f);
        if (t >= 0.5f) {
            oliveY -= Math.sin((t - 0.5f) * Math.PI * 4.0f) * s * 0.08f * (1.0f - t);
        }
        var ox = (cx + s * 0.08f).toNumber();
        var oy = oliveY.toNumber();
        dc.setColor(0x55FF00, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(ox, oy, (s * 0.12f).toNumber());
        dc.setColor(0xFF2244, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(ox + 2, oy - 2, (s * 0.04f).toNumber());
    }

    // 4. Red Wine Swirl: Deep ruby wine swirling in stemmed glass with aroma waves
    function drawRedWineSwirl(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        // Stem & base
        dc.setColor(0xDDDDFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawLine(cx, (cy + s * 0.20f).toNumber(), cx, (cy + s * 0.68f).toNumber());
        dc.drawLine((cx - s * 0.26f).toNumber(), (cy + s * 0.68f).toNumber(), (cx + s * 0.26f).toNumber(), (cy + s * 0.68f).toNumber());

        // Swirling ruby wine
        var swirl = Math.sin(t * Math.PI * 6.0f) * s * 0.11f;
        var wine = [
            pt(cx - s * 0.42f, cy - s * 0.08f + swirl),
            pt(cx + s * 0.42f, cy - s * 0.08f - swirl),
            pt(cx + s * 0.28f, cy + s * 0.18f),
            pt(cx - s * 0.28f, cy + s * 0.18f)
        ] as Array<Graphics.Point2D>;
        dc.setColor(0xCC0044, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(wine);

        // Glass bowl outline
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        dc.drawArc(cx, (cy - s * 0.05f).toNumber(), (s * 0.46f).toNumber(), Graphics.ARC_COUNTER_CLOCKWISE, 195, 345);
        dc.drawLine((cx - s * 0.44f).toNumber(), (cy - s * 0.42f).toNumber(), (cx - s * 0.45f).toNumber(), (cy - s * 0.05f).toNumber());
        dc.drawLine((cx + s * 0.44f).toNumber(), (cy - s * 0.42f).toNumber(), (cx + s * 0.45f).toNumber(), (cy - s * 0.05f).toNumber());
        dc.drawLine((cx - s * 0.44f).toNumber(), (cy - s * 0.42f).toNumber(), (cx + s * 0.44f).toNumber(), (cy - s * 0.42f).toNumber());

        // Rising aroma waves
        dc.setColor(0xFF5577, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        for (var i = -1; i <= 1; i++) {
            var ax = cx + (i * s * 0.20f).toNumber() + (Math.sin(t * Math.PI * 4.0f + i) * 5).toNumber();
            var ay = (cy - s * 0.50f - t * s * 0.35f).toNumber();
            dc.drawArc(ax, ay, 8, Graphics.ARC_CLOCKWISE, 40, 220);
        }
    }

    // 5. Tropical Sunset: Layered orange/pink/yellow drink with spinning umbrella
    function drawTropicalSunset(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        var gw = (s * 0.72f).toNumber();
        var gh = (s * 1.05f).toNumber();
        var left = cx - gw / 2;
        var top = cy - gh / 2 + (s * 0.12f).toNumber();

        // Layered sunset bands
        var bandH = (gh - 12) / 3;
        dc.setColor(0xFF5500, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(left + 4, top + 6, gw - 8, bandH, 4);
        dc.setColor(0xFF00AA, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(left + 4, top + 6 + bandH, gw - 8, bandH, 4);
        dc.setColor(0xFFFF00, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(left + 4, top + 6 + bandH * 2, gw - 8, bandH, 4);

        // Glass outline
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawRoundedRectangle(left, top, gw, gh, 10);

        // Spinning cocktail umbrella
        var ux = (cx + s * 0.25f).toNumber();
        var uy = (top - s * 0.22f).toNumber();
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        dc.drawLine(ux, uy, (cx + s * 0.05f).toNumber(), top + 18);

        var rot = t * Math.PI * 4.0f;
        var span = (Math.cos(rot) * s * 0.36f).abs() + 4.0f;
        var umb = [
            pt(ux.toFloat(), uy.toFloat() - s * 0.16f),
            pt(ux - span, uy.toFloat() + s * 0.06f),
            pt(ux + span, uy.toFloat() + s * 0.06f)
        ] as Array<Graphics.Point2D>;
        dc.setColor(0x00FFCC, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(umb);
    }

    // 6. Shot Slam: Bright lime/electric-blue shot glass dropping with shockwave rings
    function drawShotSlam(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        var dropT = t < 0.35f ? (t / 0.35f) : 1.0f;
        var offsetY = -(1.0f - dropT) * s * 0.75f;
        if (t >= 0.35f && t < 0.55f) {
            offsetY = -Math.sin(((t - 0.35f) / 0.20f) * Math.PI) * s * 0.12f;
        }

        var gy = cy + offsetY;
        var glass = [
            pt(cx - s * 0.30f, gy - s * 0.32f),
            pt(cx + s * 0.30f, gy - s * 0.32f),
            pt(cx + s * 0.22f, gy + s * 0.32f),
            pt(cx - s * 0.22f, gy + s * 0.32f)
        ] as Array<Graphics.Point2D>;
        dc.setColor(0x00FF88, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(glass);

        dc.setColor(0x00AAFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawLine(glass[0][0], glass[0][1], glass[1][0], glass[1][1]);
        dc.drawLine(glass[1][0], glass[1][1], glass[2][0], glass[2][1]);
        dc.drawLine(glass[2][0], glass[2][1], glass[3][0], glass[3][1]);
        dc.drawLine(glass[3][0], glass[3][1], glass[0][0], glass[0][1]);

        // Shockwave rings on impact
        if (t >= 0.32f) {
            var ringT = (t - 0.32f) / 0.68f;
            var baseY = (cy + s * 0.34f).toNumber();
            dc.setColor(0x00FF88, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(3);
            dc.drawCircle(cx, baseY, (s * (0.20f + ringT * 0.75f)).toNumber());
            dc.setColor(0x00AAFF, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(2);
            dc.drawCircle(cx, baseY, (s * (0.10f + ringT * 0.50f)).toNumber());
        }
    }

    // 7. Whiskey Rocks: Amber glass with tumbling ice cubes clinking & splashing
    function drawWhiskeyRocks(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        var gw = (s * 0.96f).toNumber();
        var gh = (s * 0.90f).toNumber();
        var left = cx - gw / 2;
        var top = cy - gh / 2 + (s * 0.10f).toNumber();

        // Amber whiskey fill
        dc.setColor(0xFF8800, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(left + 4, top + (gh * 0.36f).toNumber(), gw - 8, (gh * 0.60f).toNumber(), 6);

        // Tumbling ice cubes
        var clink = Math.sin(t * Math.PI * 4.0f) * s * 0.10f;
        var cubeSize = (s * 0.24f).toNumber();
        dc.setColor(0xAAEEFF, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle((cx - s * 0.28f + clink).toNumber(), (cy - s * 0.05f).toNumber(), cubeSize, cubeSize, 4);
        dc.fillRoundedRectangle((cx + s * 0.04f - clink).toNumber(), (cy + s * 0.02f).toNumber(), cubeSize, cubeSize, 4);

        // Splash droplets
        if (t > 0.2f) {
            dc.setColor(0xFFAA33, Graphics.COLOR_TRANSPARENT);
            for (var i = 0; i < 4; i++) {
                var dx = (i - 1.5f) * s * 0.22f;
                var dy = -Math.sin(t * Math.PI) * s * 0.38f - (i % 2) * 8;
                dc.fillCircle((cx + dx).toNumber(), (top + dy).toNumber(), 4);
            }
        }

        // Tumbler outline
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawRoundedRectangle(left, top, gw, gh, 8);
    }

    // 8. Fizzy Cider Burst: Bright green/gold concentric fizzy bubble explosion
    function drawFizzyCiderBurst(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        // Center pulse
        var pulseR = (s * (0.20f + 0.12f * Math.sin(t * Math.PI * 4.0f))).toNumber();
        dc.setColor(0x88FF00, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx, cy, pulseR);

        // Concentric expanding bubbles
        for (var ring = 0; ring < 2; ring++) {
            var rT = t - ring * 0.22f;
            if (rT > 0.0f) {
                var dist = s * (0.25f + rT * 0.95f);
                var count = 8 + ring * 4;
                for (var i = 0; i < count; i++) {
                    var ang = (i * 2.0f * Math.PI) / count + ring * 0.25f;
                    var bx = (cx + Math.cos(ang) * dist).toNumber();
                    var by = (cy + Math.sin(ang) * dist).toNumber();
                    var br = ((1.0f - rT * 0.5f) * (6 + (i % 3) * 3)).toNumber();
                    if (br < 2) {
                        br = 2;
                    }
                    dc.setColor((i % 2 == 0) ? 0x88FF00 : 0xFFEE00, Graphics.COLOR_TRANSPARENT);
                    dc.fillCircle(bx, by, br);
                }
            }
        }
    }

    // 9. Margarita Splash: Turquoise glass, rotating lime wheel, salt sparkles
    function drawMargaritaSplash(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        // Turquoise coupe
        var coupe = [
            pt(cx - s * 0.62f, cy - s * 0.28f),
            pt(cx + s * 0.62f, cy - s * 0.28f),
            pt(cx + s * 0.20f, cy + s * 0.15f),
            pt(cx - s * 0.20f, cy + s * 0.15f)
        ] as Array<Graphics.Point2D>;
        dc.setColor(0x00FFCC, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(coupe);

        // Stem & base
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawLine(cx, (cy + s * 0.15f).toNumber(), cx, (cy + s * 0.66f).toNumber());
        dc.drawLine((cx - s * 0.26f).toNumber(), (cy + s * 0.66f).toNumber(), (cx + s * 0.26f).toNumber(), (cy + s * 0.66f).toNumber());

        // Rotating lime wheel on rim
        var lx = (cx + s * 0.56f).toNumber();
        var ly = (cy - s * 0.30f).toNumber();
        var lr = (s * 0.22f).toNumber();
        dc.setColor(0xAAFF00, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(lx, ly, lr);
        dc.setColor(0x004400, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        var baseAng = t * Math.PI * 3.0f;
        for (var k = 0; k < 4; k++) {
            var a = baseAng + k * (Math.PI / 2.0f);
            dc.drawLine(
                (lx + Math.cos(a) * lr).toNumber(),
                (ly + Math.sin(a) * lr).toNumber(),
                (lx - Math.cos(a) * lr).toNumber(),
                (ly - Math.sin(a) * lr).toNumber()
            );
        }

        // Salt sparkles
        dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
        for (var j = 0; j < 6; j++) {
            var sx = cx - (s * 0.50f).toNumber() + ((j * 23) % (s * 1.0f).toNumber());
            var sy = (cy - s * 0.34f - Math.sin(t * Math.PI * 3.0f + j) * s * 0.14f).toNumber();
            dc.fillCircle(sx, sy, 3);
        }
    }

    // 10. Party Goblet & Confetti: Purple/gold goblet with multicolored confetti burst
    function drawPartyGoblet(dc as Graphics.Dc, cx as Number, cy as Number, s as Float, t as Float) as Void {
        // Confetti burst
        var colors = [0xAA00FF, 0xFFCC00, 0xFF0066, 0x00DDFF] as Array<Number>;
        for (var i = 0; i < 14; i++) {
            var ang = (i * 2.0f * Math.PI) / 14.0f + 0.15f;
            var dist = s * (0.20f + t * 0.95f);
            var px = (cx + Math.cos(ang) * dist).toNumber();
            var py = (cy - s * 0.10f + Math.sin(ang) * dist).toNumber();
            dc.setColor(colors[i % 4], Graphics.COLOR_TRANSPARENT);
            dc.fillRoundedRectangle(px - 4, py - 4, 8, 8, 2);
        }

        // Goblet stem & base
        dc.setColor(0xFFCC00, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(4);
        dc.drawLine(cx, (cy + s * 0.18f).toNumber(), cx, (cy + s * 0.65f).toNumber());
        dc.drawLine((cx - s * 0.25f).toNumber(), (cy + s * 0.65f).toNumber(), (cx + s * 0.25f).toNumber(), (cy + s * 0.65f).toNumber());

        // Purple goblet bowl
        var bowl = [
            pt(cx - s * 0.42f, cy - s * 0.30f),
            pt(cx + s * 0.42f, cy - s * 0.30f),
            pt(cx + s * 0.24f, cy + s * 0.18f),
            pt(cx - s * 0.24f, cy + s * 0.18f)
        ] as Array<Graphics.Point2D>;
        dc.setColor(0xAA00FF, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(bowl);
        dc.setColor(0xFFCC00, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawLine(bowl[0][0], bowl[0][1], bowl[1][0], bowl[1][1]);
    }
}

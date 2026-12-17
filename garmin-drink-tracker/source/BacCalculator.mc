import Toybox.Lang;
import Toybox.Time;
import Toybox.UserProfile;

(:glance)
module BacCalculator {
    const DEFAULT_WEIGHT_G = 75000.0f;
    const DEFAULT_R = 0.62f;
    const MALE_R = 0.68f;
    const FEMALE_R = 0.55f;
    const ALCOHOL_PER_DRINK_G = 12.0f;
    const ELIMINATION_PER_HOUR = 0.015f;

    function calculateBac() as Float {
        var timestamps = DrinkStorage.getDrinkTimestamps();
        var count = timestamps.size();
        if (count == 0) {
            return 0.0f;
        }

        var weightG = DEFAULT_WEIGHT_G;
        var r = DEFAULT_R;

        var profile = UserProfile.getProfile();
        if (profile != null) {
            var profileWeight = profile.weight;
            if (profileWeight != null && profileWeight > 0) {
                weightG = profileWeight.toFloat();
            }
            var profileGender = profile.gender;
            if (profileGender != null) {
                if (profileGender == UserProfile.GENDER_MALE) {
                    r = MALE_R;
                } else if (profileGender == UserProfile.GENDER_FEMALE) {
                    r = FEMALE_R;
                }
            }
        }

        var elapsedSec = Time.now().value() - timestamps[0];
        if (elapsedSec < 0) {
            elapsedSec = 0;
        }
        var hours = elapsedSec.toFloat() / 3600.0f;
        var totalAlcoholG = count.toFloat() * ALCOHOL_PER_DRINK_G;

        var bac = ((totalAlcoholG / (weightG * r)) * 100.0f) - (ELIMINATION_PER_HOUR * hours);
        if (bac < 0.0f) {
            bac = 0.0f;
        }
        return bac;
    }

    function formatBac(bac as Float) as String {
        return bac.format("%.2f") + "%";
    }

    function getBacColor(bac as Float) as Number {
        if (bac < 0.03f) {
            return 0x00EE66;
        } else if (bac < 0.06f) {
            return 0xFFEE00;
        } else if (bac < 0.08f) {
            return 0xFF8800;
        }
        return 0xFF2244;
    }

    function getElapsedText() as String {
        var firstTs = DrinkStorage.getFirstDrinkTimestamp();
        if (firstTs == null) {
            return "No drinks logged";
        }
        var elapsedSec = Time.now().value() - firstTs;
        if (elapsedSec < 0) {
            elapsedSec = 0;
        }
        var totalMinutes = elapsedSec / 60;
        if (totalMinutes < 1) {
            return "< 1m";
        }
        var hours = totalMinutes / 60;
        var mins = totalMinutes % 60;
        if (hours > 0) {
            return hours.toString() + "h " + mins.toString() + "m";
        }
        return mins.toString() + "m";
    }
}

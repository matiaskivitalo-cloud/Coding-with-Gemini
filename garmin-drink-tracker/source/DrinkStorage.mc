import Toybox.Application;
import Toybox.Lang;
import Toybox.Time;

(:glance)
module DrinkStorage {
    const STORAGE_KEY = "drink_timestamps";

    function getDrinkTimestamps() as Array<Number> {
        var raw = Application.Storage.getValue(STORAGE_KEY);
        var result = [] as Array<Number>;
        if (raw != null && raw instanceof Array) {
            var arr = raw as Array;
            for (var i = 0; i < arr.size(); i++) {
                var item = arr[i];
                if (item instanceof Number) {
                    result.add(item as Number);
                }
            }
        }
        return result;
    }

    function addDrink() as Number {
        var timestamps = getDrinkTimestamps();
        timestamps.add(Time.now().value());
        Application.Storage.setValue(
            STORAGE_KEY,
            timestamps as Application.Storage.ValueType
        );
        return timestamps.size();
    }

    function getDrinkCount() as Number {
        return getDrinkTimestamps().size();
    }

    function getFirstDrinkTimestamp() as Number? {
        var timestamps = getDrinkTimestamps();
        if (timestamps.size() > 0) {
            return timestamps[0];
        }
        return null;
    }

    function reset() as Void {
        Application.Storage.deleteValue(STORAGE_KEY);
    }
}

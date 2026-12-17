import Toybox.Lang;
import Toybox.WatchUi;

class MainDelegate extends WatchUi.BehaviorDelegate {
    private var _view as MainView;

    function initialize(view as MainView) {
        BehaviorDelegate.initialize();
        _view = view;
    }

    function onSelect() as Boolean {
        _view.triggerAddDrink();
        return true;
    }

    function onTap(clickEvent as WatchUi.ClickEvent) as Boolean {
        var coords = clickEvent.getCoordinates();
        if (_view.isPointInAddButton(coords[0], coords[1])) {
            _view.triggerAddDrink();
        }
        return true;
    }

    function onSwipe(swipeEvent as WatchUi.SwipeEvent) as Boolean {
        var dir = swipeEvent.getDirection();
        if (dir == WatchUi.SWIPE_LEFT) {
            return switchToBac(WatchUi.SLIDE_LEFT);
        } else if (dir == WatchUi.SWIPE_RIGHT) {
            return switchToBac(WatchUi.SLIDE_RIGHT);
        } else if (dir == WatchUi.SWIPE_UP) {
            return switchToBac(WatchUi.SLIDE_UP);
        } else if (dir == WatchUi.SWIPE_DOWN) {
            return switchToBac(WatchUi.SLIDE_DOWN);
        }
        return false;
    }

    function onNextPage() as Boolean {
        return switchToBac(WatchUi.SLIDE_UP);
    }

    function onPreviousPage() as Boolean {
        return switchToBac(WatchUi.SLIDE_DOWN);
    }

    private function switchToBac(transition as WatchUi.SlideType) as Boolean {
        var bacView = new BacView();
        WatchUi.switchToView(bacView, new BacDelegate(bacView), transition);
        return true;
    }
}

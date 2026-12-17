import Toybox.Attention;
import Toybox.Lang;
import Toybox.WatchUi;

class BacResetConfirmDelegate extends WatchUi.ConfirmationDelegate {

    function initialize() {
        ConfirmationDelegate.initialize();
    }

    function onResponse(value as WatchUi.Confirm) as Boolean {
        if (value == WatchUi.CONFIRM_YES) {
            DrinkStorage.reset();
            if (Attention has :vibrate) {
                Attention.vibrate([new Attention.VibeProfile(50, 60)]);
            }
            WatchUi.requestUpdate();
        }
        return true;
    }
}

class BacDelegate extends WatchUi.BehaviorDelegate {
    private var _view as BacView;

    function initialize(view as BacView) {
        BehaviorDelegate.initialize();
        _view = view;
    }

    function onSelect() as Boolean {
        return openResetConfirmation();
    }

    function onTap(clickEvent as WatchUi.ClickEvent) as Boolean {
        var coords = clickEvent.getCoordinates();
        if (_view.isPointInResetButton(coords[0], coords[1])) {
            return openResetConfirmation();
        }
        return true;
    }

    function onSwipe(swipeEvent as WatchUi.SwipeEvent) as Boolean {
        var dir = swipeEvent.getDirection();
        if (dir == WatchUi.SWIPE_LEFT) {
            return switchToMain(WatchUi.SLIDE_LEFT);
        } else if (dir == WatchUi.SWIPE_RIGHT) {
            return switchToMain(WatchUi.SLIDE_RIGHT);
        } else if (dir == WatchUi.SWIPE_UP) {
            return switchToMain(WatchUi.SLIDE_UP);
        } else if (dir == WatchUi.SWIPE_DOWN) {
            return switchToMain(WatchUi.SLIDE_DOWN);
        }
        return false;
    }

    function onNextPage() as Boolean {
        return switchToMain(WatchUi.SLIDE_UP);
    }

    function onPreviousPage() as Boolean {
        return switchToMain(WatchUi.SLIDE_DOWN);
    }

    function onBack() as Boolean {
        return switchToMain(WatchUi.SLIDE_RIGHT);
    }

    private function openResetConfirmation() as Boolean {
        var prompt = WatchUi.loadResource($.Rez.Strings.ResetConfirm) as String;
        var dialog = new WatchUi.Confirmation(prompt);
        WatchUi.pushView(dialog, new BacResetConfirmDelegate(), WatchUi.SLIDE_IMMEDIATE);
        return true;
    }

    private function switchToMain(transition as WatchUi.SlideType) as Boolean {
        var mainView = new MainView();
        WatchUi.switchToView(mainView, new MainDelegate(mainView), transition);
        return true;
    }
}

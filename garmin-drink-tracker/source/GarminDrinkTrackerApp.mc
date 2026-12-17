import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

(:glance)
class GarminDrinkTrackerApp extends Application.AppBase {

    function initialize() {
        AppBase.initialize();
    }

    function onStart(state as Dictionary?) as Void {
    }

    function onStop(state as Dictionary?) as Void {
    }

    (:typecheck(disableGlanceCheck))
    function getInitialView() as [Views] or [Views, InputDelegates] {
        var mainView = new MainView();
        return [ mainView, new MainDelegate(mainView) ];
    }

    (:glance)
    function getGlanceView() as [WatchUi.GlanceView] or [WatchUi.GlanceView, WatchUi.GlanceViewDelegate] or Null {
        return [ new DrinkGlanceView() ];
    }

}

function getApp() as GarminDrinkTrackerApp {
    return Application.getApp() as GarminDrinkTrackerApp;
}

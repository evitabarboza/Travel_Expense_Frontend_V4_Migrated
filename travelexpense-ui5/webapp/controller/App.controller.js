sap.ui.define([
    "./BaseController"
], function (BaseController) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.App", {

        onInit: function () {
            this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

            this.getRouter().attachRouteMatched(this._onRouteMatched, this);
        },

        onMenuButtonPress: function () {
            var oToolPage = this.byId("toolPage");
            oToolPage.setSideExpanded(!oToolPage.getSideExpanded());
        },

        onItemSelect: function (oEvent) {
            var sKey = oEvent.getParameter("item").getKey();
            // dashboard is exposed under two route names ("" and "dashboard");
            // navigate via the canonical one used by the nav list itself
            this.navTo(sKey);
        },

        _onRouteMatched: function (oEvent) {
            var sRouteName = oEvent.getParameter("name");
            var oSideNav = this.byId("sideNavigation");

            // collapse the two dashboard route names onto the same nav key,
            // and travelRequestDetail onto its parent list item
            var sKey = sRouteName;
            if (sRouteName === "dashboardDirect") {
                sKey = "dashboard";
            } else if (sRouteName === "travelRequestDetail") {
                sKey = "travelRequests";
            }

            var oItem = oSideNav.getItem() || oSideNav;
            if (oSideNav.setSelectedKey) {
                oSideNav.setSelectedKey(sKey);
            }
        }
    });
});

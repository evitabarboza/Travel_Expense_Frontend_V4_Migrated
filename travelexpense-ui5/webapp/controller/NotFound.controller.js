sap.ui.define([
    "./BaseController"
], function (BaseController) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.NotFound", {
        onNavBack: function () {
            this.navTo("dashboard");
        }
    });
});

sap.ui.define([
    "./BaseController"
], function (BaseController) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.Employees", {

        onInit: function () {
            this.getRouter().getRoute("employees").attachPatternMatched(this.onRefresh, this);
        },

        onRefresh: function () {
            var oBinding = this.byId("employeesTable").getBinding("items");
            if (oBinding) {
                oBinding.refresh();
            }
        }
    });
});

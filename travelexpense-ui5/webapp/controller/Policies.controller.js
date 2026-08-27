sap.ui.define([
    "./BaseController",
    "../model/formatter"
], function (BaseController, formatter) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.Policies", {

        formatter: formatter,

        onInit: function () {
            this.getRouter().getRoute("policies").attachPatternMatched(this.onRefresh, this);
        },

        onRefresh: function () {
            var oBinding = this.byId("policiesTable").getBinding("items");
            if (oBinding) {
                oBinding.refresh();
            }
        }
    });
});

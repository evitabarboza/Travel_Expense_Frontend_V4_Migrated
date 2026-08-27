sap.ui.define([
    "./BaseController",
    "sap/ui/model/json/JSONModel"
], function (BaseController, JSONModel) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.Dashboard", {

        onInit: function () {
            var oDashboardModel = new JSONModel({
                travelRequestCount: 0,
                travelApprovalsCount: 0,
                expenseClaimsPendingCount: 0,
                overLimitCount: 0
            });
            this.setModel(oDashboardModel, "dashboard");

            this.getRouter().getRoute("dashboard").attachPatternMatched(this._loadCounts, this);
            this.getRouter().getRoute("dashboardDirect").attachPatternMatched(this._loadCounts, this);
        },

        _loadCounts: function () {
            var oModel = this.getModel();
            var oDashboardModel = this.getModel("dashboard");

            // OData V4: use requestContexts() on a list binding to read data once
            oModel.bindList("/TravelRequests").requestContexts().then(function (aContexts) {
                oDashboardModel.setProperty("/travelRequestCount", aContexts.length);
            }).catch(function () { /* keep default */ });

            var Filter = sap.ui.model.Filter;
            var FilterOperator = sap.ui.model.FilterOperator;
            var oPendingApprovalFilter = new Filter({
                filters: [
                    new Filter("STATUS", FilterOperator.EQ, "Waiting for Manager Approval"),
                    new Filter("STATUS", FilterOperator.EQ, "Waiting for Finance Approval")
                ],
                and: false
            });
            oModel.bindList("/TravelRequests", undefined, undefined, [oPendingApprovalFilter])
                .requestContexts().then(function (aContexts) {
                    oDashboardModel.setProperty("/travelApprovalsCount", aContexts.length);
                }).catch(function () { /* keep default */ });

            oModel.bindList("/ExpenseClaims", undefined, undefined,
                [new Filter("STATUS", FilterOperator.EQ, "Pending")])
                .requestContexts().then(function (aContexts) {
                    oDashboardModel.setProperty("/expenseClaimsPendingCount", aContexts.length);
                }).catch(function () { /* keep default */ });

            this.getXsjsClient().getOverLimitExpenses().then(function (aRows) {
                oDashboardModel.setProperty("/overLimitCount", aRows.length);
            }).catch(function () { /* keep default */ });
        },

        onNavTravelRequests: function () { this.navTo("travelRequests"); },
        onNavTravelApprovals: function () { this.navTo("travelApprovals"); },
        onNavExpenseClaims: function () { this.navTo("expenseClaims"); },
        onNavExpenseApprovals: function () { this.navTo("expenseApprovals"); },
        onNavPolicies: function () { this.navTo("policies"); },
        onNavEmployees: function () { this.navTo("employees"); }
    });
});

sap.ui.define([], function () {
    "use strict";

    return {

        /**
         * Maps a TravelRequest / ExpenseClaim STATUS value to an sap.ui.core.ValueState
         */
        statusState: function (sStatus) {
            switch (sStatus) {
                case "Finance Approved":
                case "Manager Approved":
                case "APPROVED":
                    return "Success";
                case "Waiting for Manager Approval":
                case "Waiting for Finance Approval":
                case "Pending":
                    return "Warning";
                case "Rejected":
                case "REJECTED":
                    return "Error";
                case "Draft":
                    return "None";
                default:
                    return "None";
            }
        },

        statusIcon: function (sStatus) {
            switch (sStatus) {
                case "Finance Approved":
                case "Manager Approved":
                case "APPROVED":
                    return "sap-icon://accept";
                case "Waiting for Manager Approval":
                case "Waiting for Finance Approval":
                case "Pending":
                    return "sap-icon://pending";
                case "Rejected":
                case "REJECTED":
                    return "sap-icon://decline";
                case "Draft":
                    return "sap-icon://edit";
                default:
                    return "sap-icon://question-mark";
            }
        },

        policyFlagState: function (sFlag) {
            return sFlag === "OVER_LIMIT" ? "Error" : "None";
        },

        policyFlagText: function (sFlag) {
            return sFlag === "OVER_LIMIT" ? "Over Limit" : "Within Policy";
        },

        yesNo: function (sVal) {
            return sVal === "Y" ? "Yes" : "No";
        },

        /**
         * OData V2 /Date(...)/ or JS Date -> "yyyy-MM-dd" for display
         */
        shortDate: function (vDate) {
            if (!vDate) {
                return "";
            }
            var oDate = (vDate instanceof Date) ? vDate : new Date(vDate);
            if (isNaN(oDate.getTime())) {
                return "";
            }
            var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
            return oDate.getFullYear() + "-" + pad(oDate.getMonth() + 1) + "-" + pad(oDate.getDate());
        },

        currency: function (fAmount) {
            if (fAmount === undefined || fAmount === null || fAmount === "") {
                return "0.00";
            }
            return parseFloat(fAmount).toFixed(2);
        },

        submitEnabled: function (sStatus) {
            return sStatus === "Draft";
        },

        isPending: function (sStatus) {
            return sStatus === "Pending";
        },

        isManagerStage: function (sStatus) {
            return sStatus === "Waiting for Manager Approval";
        },

        isFinanceStage: function (sStatus) {
            return sStatus === "Waiting for Finance Approval";
        },

        requestTitle: function (vId) {
            return vId ? ("Travel Request " + vId) : "Travel Request";
        },

        stageLabel: function (sStatus) {
            if (sStatus === "Waiting for Manager Approval") {
                return "MANAGER";
            }
            if (sStatus === "Waiting for Finance Approval") {
                return "FINANCE";
            }
            return "";
        }
    };
});

sap.ui.define([
    "sap/ui/thirdparty/jquery"
], function (jQuery) {
    "use strict";

    /**
     * Thin wrapper around the four hand-written .xsjs action endpoints that
     * sit next to the OData service. These are plain POST/GET JSON HTTP
     * endpoints (not part of the OData model), so they are called directly
     * through the same "travelexpense_backend" destination route defined
     * in neo-app.json instead of through the OData model.
     */
    return function (sServiceBasePath) {

        function callJson(sPath, sMethod, oPayload) {
            return new Promise(function (resolve, reject) {
                jQuery.ajax({
                    url: sServiceBasePath + sPath,
                    method: sMethod,
                    contentType: "application/json",
                    data: oPayload ? JSON.stringify(oPayload) : undefined,
                    dataType: "json"
                }).done(function (oData) {
                    resolve(oData);
                }).fail(function (jqXHR) {
                    var oError;
                    try {
                        oError = JSON.parse(jqXHR.responseText);
                    } catch (e) {
                        oError = { error: jqXHR.statusText || "Request failed" };
                    }
                    reject(oError);
                });
            });
        }

        return {

            /**
             * Transitions a Draft TravelRequest to "Waiting for Manager Approval"
             */
            submitTravelRequest: function (iTravelRequestId) {
                return callJson("submitrequest.xsjs", "POST", {
                    travelRequestId: iTravelRequestId
                });
            },

            /**
             * stage: "MANAGER" | "FINANCE", action: "APPROVED" | "REJECTED"
             */
            processTravelApproval: function (iTravelRequestId, sStage, sAction, fAdvanceApproved, sComments) {
                return callJson("travelapproval.xsjs", "POST", {
                    travelRequestId: iTravelRequestId,
                    stage: sStage,
                    action: sAction,
                    advanceApproved: fAdvanceApproved || 0,
                    comments: sComments || ""
                });
            },

            /**
             * action: "APPROVED" | "REJECTED"
             */
            processExpenseApproval: function (iExpenseId, sAction, fApprovedAmount) {
                return callJson("expenseapproval.xsjs", "POST", {
                    expenseId: iExpenseId,
                    action: sAction,
                    approvedAmount: fApprovedAmount || 0
                });
            },

            /**
             * Finance "Over Limit" exceptions report (table-output procedure)
             */
            getOverLimitExpenses: function () {
                return new Promise(function (resolve, reject) {
                    jQuery.ajax({
                        url: sServiceBasePath + "overlimitexpenses.xsjs",
                        method: "GET",
                        dataType: "json"
                    }).done(function (oData) {
                        resolve((oData && oData.d && oData.d.results) || []);
                    }).fail(function (jqXHR) {
                        var oError;
                        try {
                            oError = JSON.parse(jqXHR.responseText);
                        } catch (e) {
                            oError = { error: jqXHR.statusText || "Request failed" };
                        }
                        reject(oError);
                    });
                });
            }
        };
    };
});

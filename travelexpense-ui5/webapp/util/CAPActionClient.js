sap.ui.define([
    "sap/ui/thirdparty/jquery"
], function (jQuery) {
    "use strict";

    /**
     * Thin wrapper around the CAP CustomService unbound actions.
     * The CAP OData V4 runtime exposes each action as:
     *   POST <serviceRoot>/<actionName>
     * with a JSON body of the action parameters.
     *
     * CAP (and the AppRouter in front of it) enforce CSRF protection on all
     * mutating requests.  Before the first POST we perform a lightweight
     * GET with "x-csrf-token: Fetch" to obtain a token, then attach it to
     * every subsequent POST.  The token is cached for the lifetime of this
     * client instance.
     *
     * sServiceBasePath must end with a slash, e.g.
     *   "/destinations/TE_Backend/custom/"
     */
    return function (sServiceBasePath, sODataBasePath) {

        // Cached CSRF token – fetched once, reused for all subsequent POSTs.
        var _sCsrfToken = null;

        // Use the OData service root for CSRF fetch (it always returns the token).
        // sODataBasePath defaults to replacing "/custom/" with "/travelexpense/" in sServiceBasePath.
        var _sCsrfFetchUrl = sODataBasePath ||
            sServiceBasePath.replace(/\/custom\/$/, "/travelexpense/");

        /**
         * Fetch a CSRF token from the OData service root.
         * Returns a Promise that resolves with the token string.
         */
        function _fetchCsrfToken() {
            if (_sCsrfToken) {
                return Promise.resolve(_sCsrfToken);
            }
            return new Promise(function (resolve) {
                jQuery.ajax({
                    url: _sCsrfFetchUrl,
                    method: "GET",
                    headers: {
                        "x-csrf-token": "Fetch",
                        "Accept": "application/json"
                    }
                }).done(function (oData, sStatus, jqXHR) {
                    _sCsrfToken = jqXHR.getResponseHeader("x-csrf-token") || "";
                    resolve(_sCsrfToken);
                }).fail(function (jqXHR) {
                    // Even on failure the token header may be present
                    _sCsrfToken = jqXHR.getResponseHeader("x-csrf-token") || "";
                    resolve(_sCsrfToken);
                });
            });
        }

        /**
         * Call a CAP unbound action.
         * @param {string} sAction  - action name as defined in the CDS service
         * @param {object} oParams  - action parameters object
         * @returns {Promise}
         */
        function callAction(sAction, oParams) {
            return _fetchCsrfToken().then(function (sCsrfToken) {
                return new Promise(function (resolve, reject) {
                    var oHeaders = {
                        "Accept": "application/json"
                    };
                    if (sCsrfToken) {
                        oHeaders["x-csrf-token"] = sCsrfToken;
                    }
                    jQuery.ajax({
                        url: sServiceBasePath + sAction,
                        method: "POST",
                        contentType: "application/json",
                        data: JSON.stringify(oParams || {}),
                        dataType: "json",
                        headers: oHeaders
                    }).done(function (oData) {
                        // CAP V4 returns the result directly (not wrapped in .d)
                        resolve(oData && oData.value !== undefined ? oData.value : oData);
                    }).fail(function (jqXHR) {
                        // If the token expired (403 + x-csrf-token: Required), clear
                        // the cache and retry once with a fresh token.
                        if (jqXHR.status === 403 &&
                            jqXHR.getResponseHeader("x-csrf-token") === "Required") {
                            _sCsrfToken = null;
                            callAction(sAction, oParams).then(resolve, reject);
                            return;
                        }
                        var oError;
                        try {
                            var oBody = JSON.parse(jqXHR.responseText);
                            oError = { message: (oBody.error && oBody.error.message) || jqXHR.statusText };
                        } catch (e) {
                            oError = { message: jqXHR.statusText || "Request failed" };
                        }
                        reject(oError);
                    });
                });
            });
        }

        return {

            /**
             * Transitions a Draft TravelRequest → "Waiting for Manager Approval"
             */
            submitTravelRequest: function (iTravelRequestId) {
                return callAction("submitrequest", {
                    travelRequestId: iTravelRequestId
                }).then(function (oResult) {
                    // CAP action returns a JSON string; parse it so callers get an object
                    if (typeof oResult === "string") {
                        try { return JSON.parse(oResult); } catch (e) { /* fall through */ }
                    }
                    return oResult;
                });
            },

            /**
             * Process a travel approval.
             * stage: "MANAGER" | "FINANCE", action: "APPROVED" | "REJECTED"
             */
            processTravelApproval: function (iTravelRequestId, sStage, sAction, fAdvanceApproved, sComments) {
                return callAction("travelapproval", {
                    travelRequestId: iTravelRequestId,
                    stage: sStage,
                    action: sAction,
                    advanceApproved: fAdvanceApproved || 0,
                    comments: sComments || ""
                }).then(function (oResult) {
                    if (typeof oResult === "string") {
                        try { return JSON.parse(oResult); } catch (e) { /* fall through */ }
                    }
                    return oResult;
                });
            },

            /**
             * Process an expense claim approval.
             * action: "APPROVED" | "REJECTED"
             */
            processExpenseApproval: function (iExpenseId, sAction, fApprovedAmount) {
                return callAction("expenseapproval", {
                    expenseId: iExpenseId,
                    action: sAction,
                    approvedAmount: fApprovedAmount || 0
                }).then(function (oResult) {
                    if (typeof oResult === "string") {
                        try { return JSON.parse(oResult); } catch (e) { /* fall through */ }
                    }
                    return oResult;
                });
            },

            /**
             * Finance "Over Limit" exceptions report.
             */
            getOverLimitExpenses: function () {
                return callAction("overlimitexpenses", {}).then(function (oResult) {
                    // The action returns a JSON string containing an array
                    if (typeof oResult === "string") {
                        try {
                            var oParsed = JSON.parse(oResult);
                            return Array.isArray(oParsed) ? oParsed
                                : (oParsed && oParsed.results) ? oParsed.results : [];
                        } catch (e) { /* fall through */ }
                    }
                    return Array.isArray(oResult) ? oResult : [];
                });
            }
        };
    };
});

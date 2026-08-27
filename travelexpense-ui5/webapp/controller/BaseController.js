sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/UIComponent",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "travelexpense/ui/util/CAPActionClient"
], function (Controller, UIComponent, MessageToast, MessageBox, CAPActionClient) {
    "use strict";

    return Controller.extend("travelexpense.ui.controller.BaseController", {

        getRouter: function () {
            return UIComponent.getRouterFor(this);
        },

        getModel: function (sName) {
            return this.getView().getModel(sName);
        },

        setModel: function (oModel, sName) {
            this.getView().setModel(oModel, sName);
            return this;
        },

        getResourceBundle: function () {
            return this.getOwnerComponent().getModel("i18n").getResourceBundle();
        },

        getText: function (sKey, aArgs) {
            return this.getResourceBundle().getText(sKey, aArgs);
        },

        /**
         * Lazily-created client for the CAP custom-service action endpoints.
         * Passes the OData service root as the second arg so CAPActionClient
         * fetches the CSRF token from /travelexpense/ (always reachable) rather
         * than /custom/ (which returns 404 from the Launchpad router).
         */
        getXsjsClient: function () {
            if (!this._oCAPActionClient) {
                var sCustomPath = this.getOwnerComponent().getServiceBasePath();
                // Derive OData root: /destinations/TE_Backend/travelexpense/
                var sODataPath = sCustomPath.replace(/\/custom\/$/, "/travelexpense/");
                this._oCAPActionClient = CAPActionClient(sCustomPath, sODataPath);
            }
            return this._oCAPActionClient;
        },

        navTo: function (sRouteName, oParameters) {
            this.getRouter().navTo(sRouteName, oParameters);
        },

        navBack: function () {
            var oHistory = sap.ui.core.routing.History.getInstance();
            var sPreviousHash = oHistory.getPreviousHash();
            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getRouter().navTo("dashboard", {}, true);
            }
        },

        toast: function (sMessage) {
            MessageToast.show(sMessage);
        },

        showError: function (oError, sFallback) {
            // OData V4 errors surface as oError.message or inside oError.error.message
            var sMessage = (oError && oError.error) ? oError.error
                : (oError && oError.message) ? oError.message
                : (sFallback || "Something went wrong.");
            MessageBox.error(sMessage);
        },

        busyOn: function () {
            this.getView().setBusy(true);
        },

        busyOff: function () {
            this.getView().setBusy(false);
        }
    });
});

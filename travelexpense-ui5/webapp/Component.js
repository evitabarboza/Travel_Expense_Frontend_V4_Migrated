sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/Device",
    "travelexpense/ui/model/models"
], function (UIComponent, Device, models) {
    "use strict";

    return UIComponent.extend("travelexpense.ui.Component", {

        metadata: {
            manifest: "json"
        },

        /**
         * The component is initialized by UI5 automatically during the startup
         * of the app and calls the init method once.
         */
        init: function () {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // Base path to the CAP custom-action service (OData V4 bound actions).
            // Routes through the AppRouter destination "TE_Backend" defined in xs-app.json.
            this._sServiceBasePath = "/destinations/TE_Backend/custom/";

            // enable routing
            this.getRouter().initialize();
        },

        /**
         * Base path to the CAP custom-action service, reached through the
         * AppRouter destination "TE_Backend". The OData V4 model itself is
         * configured via manifest.json dataSources; this is only for the
         * unbound CAP actions (submitrequest, travelapproval, etc.).
         * @returns {string} base path ending in a slash
         */
        getServiceBasePath: function () {
            return this._sServiceBasePath;
        },

        getContentDensityClass: function () {
            if (!this._sContentDensityClass) {
                if (!Device.support.touch) {
                    this._sContentDensityClass = "sapUiSizeCompact";
                } else {
                    this._sContentDensityClass = "sapUiSizeCozy";
                }
            }
            return this._sContentDensityClass;
        }
    });
});

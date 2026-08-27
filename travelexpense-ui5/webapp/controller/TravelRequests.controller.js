sap.ui.define([
    "./BaseController",
    "../model/formatter",
    "sap/ui/core/Fragment",
    "sap/m/MessageBox"
], function (BaseController, formatter, Fragment, MessageBox) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.TravelRequests", {

        formatter: formatter,

        onInit: function () {
            this.getRouter().getRoute("travelRequests").attachPatternMatched(this.onRefresh, this);
        },

        onRefresh: function () {
            var oBinding = this.byId("travelRequestsTable").getBinding("items");
            if (oBinding) {
                oBinding.refresh();
            }
        },

        onOpenTravelRequest: function (oEvent) {
            var oContext = oEvent.getSource().getBindingContext();
            var iId = oContext.getProperty("TRAVEL_REQUEST_ID");
            this.navTo("travelRequestDetail", { travelRequestId: iId });
        },

        onNewTravelRequest: function () {
            var oView = this.getView();
            if (!this._pNewDialog) {
                this._pNewDialog = Fragment.load({
                    id: oView.getId(),
                    name: "travelexpense.ui.fragment.NewTravelRequest",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._pNewDialog.then(function (oDialog) {
                this._clearNewTravelRequestForm();
                oDialog.open();
            }.bind(this));
        },

        onAdvanceRequiredChange: function (oEvent) {
            var bRequired = oEvent.getParameter("state");
            var oView = this.getView();
            Fragment.byId(oView.getId(), "ntrAdvanceAmountInput").setEnabled(bRequired);
            if (!bRequired) {
                Fragment.byId(oView.getId(), "ntrAdvanceAmountInput").setValue("");
            }
        },

        onCancelNewTravelRequest: function () {
            Fragment.byId(this.getView().getId(), "newTravelRequestDialog").close();
        },

        onSaveNewTravelRequest: function () {
            var sId = this.getView().getId();
            var oEmployeeSelect = Fragment.byId(sId, "ntrEmployeeSelect");
            var sEmployeeId = oEmployeeSelect.getSelectedKey();
            var sPurpose = Fragment.byId(sId, "ntrPurposeInput").getValue().trim();
            var sTravelType = Fragment.byId(sId, "ntrTravelTypeSelect").getSelectedKey();
            var sSource = Fragment.byId(sId, "ntrSourceInput").getValue().trim();
            var sDestination = Fragment.byId(sId, "ntrDestinationInput").getValue().trim();
            var oStartDate = Fragment.byId(sId, "ntrStartDatePicker").getDateValue();
            var oEndDate = Fragment.byId(sId, "ntrEndDatePicker").getDateValue();
            var sEstimatedCost = Fragment.byId(sId, "ntrEstimatedCostInput").getValue();
            var bAdvanceRequired = Fragment.byId(sId, "ntrAdvanceRequiredSwitch").getState();
            var sAdvanceAmount = Fragment.byId(sId, "ntrAdvanceAmountInput").getValue();

            if (!sEmployeeId || !sPurpose || !sTravelType || !sDestination || !oStartDate || !oEndDate) {
                this.toast(this.getText("msgFillRequiredFields"));
                return;
            }

            // OData V4: create via the table's list binding; CAP auto-assigns the key
            var oBinding = this.byId("travelRequestsTable").getBinding("items");
            var oPayload = {
                EMPLOYEE_ID: parseInt(sEmployeeId, 10),
                PURPOSE: sPurpose,
                TRAVEL_TYPE: sTravelType,
                SOURCE: sSource,
                DESTINATION: sDestination,
                START_DATE: oStartDate.toISOString().substring(0, 10),
                END_DATE: oEndDate.toISOString().substring(0, 10),
                ESTIMATED_COST: sEstimatedCost ? parseFloat(sEstimatedCost) : 0,
                ADVANCE_REQUIRED: bAdvanceRequired ? "Y" : "N",
                ADVANCE_AMOUNT_REQUESTED: bAdvanceRequired && sAdvanceAmount ? parseFloat(sAdvanceAmount) : 0,
                ADVANCE_AMOUNT_APPROVED: 0,
                STATUS: "Draft",
                REIMBURSED_AMOUNT: 0
            };

            this.busyOn();
            var oContext = oBinding.create(oPayload);
            oContext.created().then(function () {
                this.busyOff();
                Fragment.byId(sId, "newTravelRequestDialog").close();
                this.toast(this.getText("msgTravelRequestCreated",
                    [oContext.getProperty("TRAVEL_REQUEST_ID")]));
                this.onRefresh();
            }.bind(this)).catch(function (oError) {
                this.busyOff();
                this.showError(oError);
            }.bind(this));
        },

        onSubmitTravelRequest: function (oEvent) {
            var oContext = oEvent.getSource().getBindingContext();
            var iId = oContext.getProperty("TRAVEL_REQUEST_ID");

            MessageBox.confirm(this.getText("confirmSubmitText", [iId]), {
                title: this.getText("confirmSubmitTitle"),
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.OK) {
                        return;
                    }
                    this.busyOn();
                    this.getXsjsClient().submitTravelRequest(iId).then(function (oResult) {
                        this.busyOff();
                        this.toast(this.getText("msgTravelRequestSubmitted", [iId, oResult.status]));
                        this.onRefresh();
                    }.bind(this)).catch(function (oError) {
                        this.busyOff();
                        this.showError(oError);
                    }.bind(this));
                }.bind(this)
            });
        },

        _clearNewTravelRequestForm: function () {
            var sId = this.getView().getId();
            Fragment.byId(sId, "ntrEmployeeSelect").setSelectedKey("");
            Fragment.byId(sId, "ntrPurposeInput").setValue("");
            Fragment.byId(sId, "ntrTravelTypeSelect").setSelectedKey("Domestic");
            Fragment.byId(sId, "ntrSourceInput").setValue("");
            Fragment.byId(sId, "ntrDestinationInput").setValue("");
            Fragment.byId(sId, "ntrStartDatePicker").setValue("");
            Fragment.byId(sId, "ntrEndDatePicker").setValue("");
            Fragment.byId(sId, "ntrEstimatedCostInput").setValue("");
            Fragment.byId(sId, "ntrAdvanceRequiredSwitch").setState(false);
            Fragment.byId(sId, "ntrAdvanceAmountInput").setValue("").setEnabled(false);
        }

    });
});

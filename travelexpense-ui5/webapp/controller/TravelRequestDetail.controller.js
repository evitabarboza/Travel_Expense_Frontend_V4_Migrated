sap.ui.define([
    "./BaseController",
    "../model/formatter",
    "sap/ui/core/Fragment"
], function (BaseController, formatter, Fragment) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.TravelRequestDetail", {

        formatter: formatter,

        onInit: function () {
            this.getRouter().getRoute("travelRequestDetail").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            this._iTravelRequestId = parseInt(oEvent.getParameter("arguments").travelRequestId, 10);
            this._bindToRequest();
        },

        _bindToRequest: function () {
            // OData V4: bindObject instead of bindElement; $expand via parameters
            this.getView().bindObject({
                path: "/TravelRequests(" + this._iTravelRequestId + ")",
                parameters: { $expand: "Employee" }
            });
        },

        onRefresh: function () {
            // OData V4: getObjectBinding() instead of getElementBinding()
            var oBinding = this.getView().getObjectBinding();
            if (oBinding) {
                oBinding.refresh();
            }
            ["subExpenseClaimsTable", "subApprovalLogTable"].forEach(function (sId) {
                var oControl = this.byId(sId);
                var oItemsBinding = oControl && oControl.getBinding("items");
                if (oItemsBinding) {
                    oItemsBinding.refresh();
                }
            }.bind(this));
        },

        onNavBack: function () {
            this.navTo("travelRequests");
        },

        onSubmitTravelRequest: function () {
            this.busyOn();
            this.getXsjsClient().submitTravelRequest(this._iTravelRequestId).then(function (oResult) {
                this.busyOff();
                this.toast(this.getText("msgTravelRequestSubmitted", [this._iTravelRequestId, oResult.status]));
                this.onRefresh();
            }.bind(this)).catch(function (oError) {
                this.busyOff();
                this.showError(oError);
            }.bind(this));
        },

        onApproveTravelRequest: function () {
            this._processApproval("APPROVED");
        },

        onRejectTravelRequest: function () {
            this._processApproval("REJECTED");
        },

        _processApproval: function (sAction) {
            var oContext = this.getView().getBindingContext();
            var sStatus = oContext.getProperty("STATUS");
            var sStage = formatter.stageLabel(sStatus);
            var sComments = this.byId("approvalCommentsInput").getValue();

            var fAdvanceApproved = 0;
            if (sStage === "FINANCE") {
                var sEntered = this.byId("advanceApprovedInput").getValue();
                fAdvanceApproved = sEntered !== "" ? parseFloat(sEntered) : parseFloat(oContext.getProperty("ADVANCE_AMOUNT_REQUESTED")) || 0;
            }

            this.busyOn();
            this.getXsjsClient().processTravelApproval(this._iTravelRequestId, sStage, sAction, fAdvanceApproved, sComments)
                .then(function (oResult) {
                    this.busyOff();
                    this.byId("approvalCommentsInput").setValue("");
                    this.toast(this.getText("msgApprovalProcessed", [this._iTravelRequestId, oResult.status]));
                    this.onRefresh();
                }.bind(this))
                .catch(function (oError) {
                    this.busyOff();
                    this.showError(oError);
                }.bind(this));
        },

        onNewExpenseClaim: function () {
            var oView = this.getView();
            if (!this._pNewClaimDialog) {
                this._pNewClaimDialog = Fragment.load({
                    id: oView.getId(),
                    name: "travelexpense.ui.fragment.NewExpenseClaim",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._pNewClaimDialog.then(function (oDialog) {
                var sId = oView.getId();
                Fragment.byId(sId, "necTravelRequestSelect").setSelectedKey(String(this._iTravelRequestId)).setEnabled(false);
                Fragment.byId(sId, "necExpenseDatePicker").setValue("");
                Fragment.byId(sId, "necExpenseTypeSelect").setSelectedKey("Hotel");
                Fragment.byId(sId, "necRequestedAmountInput").setValue("");
                oDialog.open();
            }.bind(this));
        },

        onCancelNewExpenseClaim: function () {
            Fragment.byId(this.getView().getId(), "newExpenseClaimDialog").close();
        },

        onSaveNewExpenseClaim: function () {
            var sId = this.getView().getId();
            var sTravelRequestId = Fragment.byId(sId, "necTravelRequestSelect").getSelectedKey();
            var oExpenseDate = Fragment.byId(sId, "necExpenseDatePicker").getDateValue();
            var sExpenseType = Fragment.byId(sId, "necExpenseTypeSelect").getSelectedKey();
            var sRequestedAmount = Fragment.byId(sId, "necRequestedAmountInput").getValue();

            if (!sTravelRequestId || !oExpenseDate || !sExpenseType || !sRequestedAmount) {
                this.toast(this.getText("msgFillExpenseFields"));
                return;
            }

            // OData V4: create via the sub-table's list binding; CAP auto-assigns the key
            var oClaimsTable = this.byId("subExpenseClaimsTable");
            var oBinding = oClaimsTable
                ? oClaimsTable.getBinding("items")
                : this.getModel().bindList("/ExpenseClaims");

            var oPayload = {
                TRAVEL_REQUEST_ID: parseInt(sTravelRequestId, 10),
                EXPENSE_DATE: oExpenseDate.toISOString().substring(0, 10),
                EXPENSE_TYPE: sExpenseType,
                REQUESTED_AMOUNT: parseFloat(sRequestedAmount),
                APPROVED_AMOUNT: 0,
                STATUS: "Pending"
            };

            this.busyOn();
            var oContext = oBinding.create(oPayload);
            oContext.created().then(function () {
                this.busyOff();
                Fragment.byId(sId, "newExpenseClaimDialog").close();
                this.toast(this.getText("msgExpenseClaimCreated",
                    [oContext.getProperty("EXPENSE_ID")]));
                this.onRefresh();
            }.bind(this)).catch(function (oError) {
                this.busyOff();
                this.showError(oError);
            }.bind(this));
        }
    });
});

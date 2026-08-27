sap.ui.define([
    "./BaseController",
    "../model/formatter",
    "sap/ui/core/Fragment"
], function (BaseController, formatter, Fragment) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.TravelApprovals", {

        formatter: formatter,

        onInit: function () {
            this.getRouter().getRoute("travelApprovals").attachPatternMatched(this.onRefresh, this);
        },

        onRefresh: function () {
            ["managerQueueTable", "financeQueueTable"].forEach(function (sId) {
                var oBinding = this.byId(sId).getBinding("items");
                if (oBinding) {
                    oBinding.refresh();
                }
            }.bind(this));
        },

        onTabSelect: function () { /* tables are already live-bound, nothing extra needed */ },

        onApprovePress: function (oEvent) {
            this._openProcessDialog(oEvent, "APPROVED");
        },

        onRejectPress: function (oEvent) {
            this._openProcessDialog(oEvent, "REJECTED");
        },

        _openProcessDialog: function (oEvent, sAction) {
            var oContext = oEvent.getSource().getBindingContext();
            this._oPendingContext = oContext;
            this._sPendingAction = sAction;

            var iId = oContext.getProperty("TRAVEL_REQUEST_ID");
            var sPurpose = oContext.getProperty("PURPOSE");
            var sStatus = oContext.getProperty("STATUS");
            var sStage = formatter.stageLabel(sStatus);
            var bFinance = sStage === "FINANCE";

            var oView = this.getView();
            if (!this._pDialog) {
                this._pDialog = Fragment.load({
                    id: oView.getId(),
                    name: "travelexpense.ui.fragment.ProcessTravelApproval",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pDialog.then(function (oDialog) {
                var sId = oView.getId();
                oDialog.setTitle(this.getText(sAction === "APPROVED" ? "btnApprove" : "btnReject") + " - " + this.getText("processApprovalTitle"));
                Fragment.byId(sId, "ptaSummaryText").setText(this.getText("processApprovalText", [iId, sPurpose]));
                Fragment.byId(sId, "ptaAdvanceLabel").setVisible(bFinance && sAction === "APPROVED");
                Fragment.byId(sId, "ptaAdvanceApprovedInput").setVisible(bFinance && sAction === "APPROVED")
                    .setValue("")
                    .setPlaceholder(formatter.currency(oContext.getProperty("ADVANCE_AMOUNT_REQUESTED")));
                Fragment.byId(sId, "ptaCommentsInput").setValue("");
                Fragment.byId(sId, "ptaConfirmButton").setType(sAction === "APPROVED" ? "Accept" : "Reject");
                oDialog.open();
            }.bind(this));
        },

        onCancelProcessDialog: function () {
            Fragment.byId(this.getView().getId(), "processTravelApprovalDialog").close();
        },

        onConfirmProcessDialog: function () {
            var sId = this.getView().getId();
            var oContext = this._oPendingContext;
            var sAction = this._sPendingAction;
            var iTravelRequestId = oContext.getProperty("TRAVEL_REQUEST_ID");
            var sStage = formatter.stageLabel(oContext.getProperty("STATUS"));
            var sComments = Fragment.byId(sId, "ptaCommentsInput").getValue();

            var fAdvanceApproved = 0;
            if (sStage === "FINANCE" && sAction === "APPROVED") {
                var sEntered = Fragment.byId(sId, "ptaAdvanceApprovedInput").getValue();
                fAdvanceApproved = sEntered !== "" ? parseFloat(sEntered) : parseFloat(oContext.getProperty("ADVANCE_AMOUNT_REQUESTED")) || 0;
            }

            this.busyOn();
            this.getXsjsClient().processTravelApproval(iTravelRequestId, sStage, sAction, fAdvanceApproved, sComments)
                .then(function (oResult) {
                    this.busyOff();
                    Fragment.byId(sId, "processTravelApprovalDialog").close();
                    this.toast(this.getText("msgApprovalProcessed", [iTravelRequestId, oResult.status]));
                    this.onRefresh();
                }.bind(this))
                .catch(function (oError) {
                    this.busyOff();
                    this.showError(oError);
                }.bind(this));
        }
    });
});

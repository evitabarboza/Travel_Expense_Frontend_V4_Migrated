sap.ui.define([
    "./BaseController",
    "../model/formatter",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel"
], function (BaseController, formatter, Fragment, JSONModel) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.ExpenseApprovals", {

        formatter: formatter,

        onInit: function () {
            this.setModel(new JSONModel([]), "overlimit");
            this.getRouter().getRoute("expenseApprovals").attachPatternMatched(this.onRefresh, this);
        },

        onRefresh: function () {
            var oBinding = this.byId("pendingClaimsTable").getBinding("items");
            if (oBinding) {
                oBinding.refresh();
            }
            this._loadOverLimit();
        },

        _loadOverLimit: function () {
            this.getXsjsClient().getOverLimitExpenses().then(function (aRows) {
                this.getModel("overlimit").setData(aRows);
            }.bind(this)).catch(function (oError) {
                this.showError(oError, "Could not load the over-limit exceptions report.");
            }.bind(this));
        },

        onApproveClaimPress: function (oEvent) {
            this._openDialog(oEvent, "APPROVED");
        },

        onRejectClaimPress: function (oEvent) {
            this._openDialog(oEvent, "REJECTED");
        },

        _openDialog: function (oEvent, sAction) {
            var oContext = oEvent.getSource().getBindingContext();
            this._oPendingContext = oContext;
            this._sPendingAction = sAction;

            var iExpenseId = oContext.getProperty("EXPENSE_ID");
            var sType = oContext.getProperty("EXPENSE_TYPE");
            var fRequested = oContext.getProperty("REQUESTED_AMOUNT");

            var oView = this.getView();
            if (!this._pDialog) {
                this._pDialog = Fragment.load({
                    id: oView.getId(),
                    name: "travelexpense.ui.fragment.ProcessExpenseApproval",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pDialog.then(function (oDialog) {
                var sId = oView.getId();
                oDialog.setTitle(this.getText(sAction === "APPROVED" ? "btnApproveClaim" : "btnRejectClaim") + " - " + this.getText("processExpenseApprovalTitle"));
                Fragment.byId(sId, "peaSummaryText").setText("Expense " + iExpenseId + " (" + sType + ")");
                var bShowAmount = sAction === "APPROVED";
                Fragment.byId(sId, "peaApprovedAmountLabel").setVisible(bShowAmount);
                Fragment.byId(sId, "peaApprovedAmountInput").setVisible(bShowAmount)
                    .setValue(bShowAmount ? formatter.currency(fRequested) : "");
                Fragment.byId(sId, "peaConfirmButton").setType(bShowAmount ? "Accept" : "Reject");
                oDialog.open();
            }.bind(this));
        },

        onCancelExpenseApproval: function () {
            Fragment.byId(this.getView().getId(), "processExpenseApprovalDialog").close();
        },

        onConfirmExpenseApproval: function () {
            var sId = this.getView().getId();
            var oContext = this._oPendingContext;
            var sAction = this._sPendingAction;
            var iExpenseId = oContext.getProperty("EXPENSE_ID");

            var fApprovedAmount = 0;
            if (sAction === "APPROVED") {
                var sEntered = Fragment.byId(sId, "peaApprovedAmountInput").getValue();
                fApprovedAmount = sEntered !== "" ? parseFloat(sEntered) : parseFloat(oContext.getProperty("REQUESTED_AMOUNT")) || 0;
            }

            this.busyOn();
            this.getXsjsClient().processExpenseApproval(iExpenseId, sAction, fApprovedAmount)
                .then(function (oResult) {
                    this.busyOff();
                    Fragment.byId(sId, "processExpenseApprovalDialog").close();
                    var sMsg = "Expense claim " + iExpenseId + " is now " + oResult.status +
                        (oResult.policyFlag === "OVER_LIMIT" ? " (capped by policy)" : "") + ".";
                    this.toast(sMsg);
                    this.onRefresh();
                }.bind(this))
                .catch(function (oError) {
                    this.busyOff();
                    this.showError(oError);
                }.bind(this));
        }
    });
});

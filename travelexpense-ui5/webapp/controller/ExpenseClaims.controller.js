sap.ui.define([
    "./BaseController",
    "../model/formatter",
    "sap/ui/core/Fragment"
], function (BaseController, formatter, Fragment) {
    "use strict";

    return BaseController.extend("travelexpense.ui.controller.ExpenseClaims", {

        formatter: formatter,

        onInit: function () {
            this.getRouter().getRoute("expenseClaims").attachPatternMatched(this.onRefresh, this);
        },

        onRefresh: function () {
            var oBinding = this.byId("expenseClaimsTable").getBinding("items");
            if (oBinding) {
                oBinding.refresh();
            }
        },

        onOpenTravelRequest: function (oEvent) {
            var oContext = oEvent.getSource().getBindingContext();
            this.navTo("travelRequestDetail", { travelRequestId: oContext.getProperty("TRAVEL_REQUEST_ID") });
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
                Fragment.byId(sId, "necTravelRequestSelect").setSelectedKey("").setEnabled(true);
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

            // OData V4: create via the table's list binding; CAP auto-assigns the key
            var oBinding = this.byId("expenseClaimsTable").getBinding("items");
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

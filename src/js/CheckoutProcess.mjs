import { getLocalStorage, setLocalStorage, alertMessage } from "./utils.mjs";
import ExternalServices from "./ExternalServices.mjs";

const services = new ExternalServices();

function formDataToJSON(formElement) {
    const formData = new FormData(formElement);
    const convertedJSON = {};

    formData.forEach((value, key) => {
        convertedJSON[key] = value;
    });

    return convertedJSON;
}

function packageItems(items) {
    return items.map((item) => ({
        id: item.Id,
        name: item.Name,
        price: item.FinalPrice,
        quantity: item.quantity || 1,
    }));
}

export default class CheckoutProcess {
    constructor(key, outputSelector) {
        this.key = key;
        this.outputSelector = outputSelector;
        this.list = [];
        this.itemTotal = 0;
        this.shipping = 0;
        this.tax = 0;
        this.orderTotal = 0;
    }

    init() {
        this.list = getLocalStorage(this.key) || [];
        this.calculateItemSubTotal();
    }

    calculateItemSubTotal() {
        const summaryElement = document.querySelector(
            `${this.outputSelector} #cartTotal`
        );
        const itemNumElement = document.querySelector(
            `${this.outputSelector} #num-items`
        );

        const totalQuantity = this.list.reduce(
            (sum, item) => sum + (item.quantity || 1),
            0
        );
        itemNumElement.innerText = totalQuantity;

        this.itemTotal = this.list.reduce(
            (sum, item) => sum + item.FinalPrice * (item.quantity || 1),
            0
        );
        summaryElement.innerText = `$${this.itemTotal.toFixed(2)}`;
    }

    calculateOrderTotal() {
        const totalQuantity = this.list.reduce(
            (sum, item) => sum + (item.quantity || 1),
            0
        );

        this.tax = this.itemTotal * 0.06;
        this.shipping = totalQuantity > 0 ? 10 + (totalQuantity - 1) * 2 : 0;
        this.orderTotal = this.itemTotal + this.tax + this.shipping;

        this.displayOrderTotals();
    }

    displayOrderTotals() {
        const tax = document.querySelector(`${this.outputSelector} #tax`);
        const shipping = document.querySelector(`${this.outputSelector} #shipping`);
        const orderTotal = document.querySelector(
            `${this.outputSelector} #orderTotal`
        );

        tax.innerText = `$${this.tax.toFixed(2)}`;
        shipping.innerText = `$${this.shipping.toFixed(2)}`;
        orderTotal.innerText = `$${this.orderTotal.toFixed(2)}`;
    }

    async checkout(form) {
        const json = formDataToJSON(form);

        json.orderDate = new Date().toISOString();
        json.orderTotal = this.orderTotal.toFixed(2);
        json.tax = this.tax.toFixed(2);
        json.shipping = this.shipping;
        json.items = packageItems(this.list);

        try {
            const res = await services.checkout(json);
            console.log("Order response:", res);
            setLocalStorage("so-cart", []);
            location.assign("/checkout/success.html");
        } catch (err) {
            // Remove alertas anteriores antes de mostrar os novos
            const existingAlerts = document.querySelectorAll(".alert");
            existingAlerts.forEach((alert) => alert.remove());

            for (let message in err.message) {
                alertMessage(err.message[message]);
            }
            console.error("Checkout error:", err);
        }
    }
}
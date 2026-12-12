"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateOrder = exports.contactSupport = exports.submitOrder = void 0;
exports.placeOrder = placeOrder;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const database = 'ai-studio-742678d4-628e-4657-bab6-bb2038a4edc5';
function field(value, max = 150) {
    if (typeof value !== 'string' || !value.trim() || value.length > max || /[<>\x00-\x1f]/.test(value))
        throw new https_1.HttpsError('invalid-argument', 'Check contact and delivery details.');
    return value.trim();
}
exports.submitOrder = (0, https_1.onCall)((request) => placeOrder(request, (0, firestore_1.getFirestore)(database)));
async function placeOrder(request, db) {
    const account = request.auth;
    if (!account?.token.email_verified || !account.token.email)
        throw new https_1.HttpsError('unauthenticated', 'Sign in with Google.');
    const email = account.token.email.toLowerCase();
    const input = request.data;
    const id = field(input?.order_id, 50), boxes = input.boxes, size = input.items?.[0]?.bottle_size;
    const details = input.customer_details || {};
    const phone = field(details.phone, 20), pincode = field(details.pincode, 6);
    if (!/^MM-[\da-f-]{36}$/.test(id) ||
        !Number.isSafeInteger(boxes) ||
        boxes < 1 ||
        boxes > 9999 ||
        !['500ml', '1L'].includes(size) ||
        !/^(91)?[6-9]\d{9}$/.test(phone.replace(/\D/g, '')) ||
        !/^5[6-9]\d{4}$/.test(pincode) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(input.required_date))
        throw new https_1.HttpsError('invalid-argument', 'Check size, boxes, delivery date, phone and PIN.');
    const customer = {
        name: field(details.name),
        restaurant_name: field(details.restaurant_name),
        address: field(String(details.address ?? '').replace(/[\r\n]/g, ' '), 600),
        phone,
        email,
        pincode,
        login_email: email,
    };
    const label = input.label_details || {};
    if (typeof label !== 'object' ||
        Array.isArray(label) ||
        JSON.stringify(label).length > 5000 ||
        Object.values(label).some((v) => v != null && !['string', 'boolean'].includes(typeof v)))
        throw new https_1.HttpsError('invalid-argument', 'Invalid label');
    return db.runTransaction(async (tx) => {
        const order = db.doc('orders/' + id), product = db.doc('products/' + size), rate = db.doc('submission_limits/' + account.uid);
        const [prior, sku, last, user, block, phoneBlock] = await tx.getAll(order, product, rate, db.doc('users/' + email), db.doc('blocked_users/' + email), db.doc('blocked_users/' + phone.replace(/\D/g, '').slice(-10)));
        if (prior.exists) {
            if (prior.get('uid') === account.uid)
                return { id };
            throw new https_1.HttpsError('already-exists', 'Order ID conflict');
        }
        if (user.get('is_blocked') || block.exists || phoneBlock.exists)
            throw new https_1.HttpsError('permission-denied', 'Contact support.');
        if (Date.now() - (last.get('at') || 0) < 10000)
            throw new https_1.HttpsError('resource-exhausted', 'Please wait ten seconds.');
        const stock = sku.get('stock');
        if (sku.exists &&
            (sku.get('available') === false ||
                (stock != null && (!Number.isSafeInteger(stock) || stock < boxes))))
            throw new https_1.HttpsError('failed-precondition', 'Insufficient stock.');
        if (stock != null)
            tx.update(product, { stock: stock - boxes });
        tx.set(rate, { at: Date.now() });
        tx.create(order, {
            id,
            order_id: id,
            user_id: email,
            uid: account.uid,
            boxes,
            items: [{ bottle_size: size, boxes, quantity: boxes * 12 }],
            total_amount: (boxes * 10000 - 1) / 100,
            status: 'Pending',
            payment_method: 'COD',
            payment_status: 'Pending',
            required_date: input.required_date,
            branding: {
                type: field(input.branding?.type),
                require_approval: true,
                approval_status: 'Pending',
            },
            label_details: label,
            customer_details: customer,
            created_at: firestore_1.FieldValue.serverTimestamp(),
            syncedToCloud: true,
        });
        tx.create(db.doc('inventory_records/' + id), {
            size,
            boxes,
            created_at: firestore_1.FieldValue.serverTimestamp(),
        });
        return { id };
    });
}
exports.contactSupport = (0, https_1.onCall)(async (request) => {
    if (!request.auth?.token.email_verified)
        throw new https_1.HttpsError('unauthenticated', 'Please sign in.');
    const uid = request.auth.uid, email = request.auth.token.email;
    const message = field(String(request.data?.message ?? '').replace(/[\n\r]/g, ' '), 1500);
    const db = (0, firestore_1.getFirestore)(database);
    await db.runTransaction(async (tx) => {
        const rate = db.doc('support_limits/' + uid);
        if (Date.now() - ((await tx.get(rate)).get('at') || 0) < 60000)
            throw new https_1.HttpsError('resource-exhausted', 'Wait one minute before sending again.');
        tx.set(rate, { at: Date.now() });
        tx.create(db.collection('contact_messages').doc(), {
            uid,
            email,
            message,
            at: firestore_1.FieldValue.serverTimestamp(),
        });
    });
    return { sent: true };
});
// Public aggregates never contain order IDs, account IDs or customer names.
exports.rateOrder = (0, https_1.onCall)(async (request) => {
    if (!request.auth?.token.email_verified)
        throw new https_1.HttpsError('unauthenticated', 'Sign in first.');
    const id = field(request.data?.id, 64), stars = request.data?.stars;
    if (!/^MM-[\da-f-]{36}$/.test(id) || !Number.isInteger(stars) || stars < 1 || stars > 5)
        throw new https_1.HttpsError('invalid-argument', 'Invalid rating.');
    const uid = request.auth.uid;
    const db = (0, firestore_1.getFirestore)(database);
    await db.runTransaction(async (tx) => {
        const order = await tx.get(db.doc('orders/' + id));
        if (!order.exists || order.get('uid') !== uid || order.get('status') !== 'Delivered')
            throw new https_1.HttpsError('permission-denied', 'Delivered orders only.');
        const review = db.doc('reviews/' + id);
        const previous = await tx.get(review);
        const size = order.get('items')[0].bottle_size;
        tx.set(review, { stars, uid, size, at: firestore_1.FieldValue.serverTimestamp() });
        tx.set(db.doc('products/' + size), {
            stars: firestore_1.FieldValue.increment(stars - (previous.get('stars') || 0)),
            ratings: firestore_1.FieldValue.increment(previous.exists ? 0 : 1),
        }, { merge: true });
    });
    return { saved: true };
});
//# sourceMappingURL=commerce.js.map
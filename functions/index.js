// استدعاء مكتبات Firebase
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {onRequest} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");

// تهيئة تطبيق Firebase Admin SDK
initializeApp();

// الحصول على مرجع قاعدة البيانات Firestore
const db = getFirestore();

/**
 * دالة تحقق تسجيل الدخول
 * هذه الدالة تستقبل badgeNumber و password من الواجهة الأمامية (Login.jsx)
 * وتتحقق إن كانت القيم موجودة في قاعدة Firestore
 */
exports.loginUser = onRequest(async (req, res) => {
  try {
    // السماح بطلبات POST فقط
    if (req.method !== "POST") {
      return res.status(405).json({error: "Method not allowed"});
    }

    const {badgeNumber, password} = req.body;

    // التحقق من البيانات المرسلة
    if (!badgeNumber || !password) {
      return res.status(400).json({error: "badgeNumber and password required"});
    }

    // البحث عن المستخدم في Firestore
    const usersRef = db.collection("users");
    const snapshot = await usersRef
        .where("badgeNumber", "==", badgeNumber)
        .where("password", "==", password)
        .get();


    if (snapshot.empty) {
      return res.status(401).json({error: "Invalid credentials"});
    }

    // استخراج المستخدم
    let userData = {};
    snapshot.forEach((doc) => {
      userData = doc.data();
    });

    // تسجيل الدخول ناجح ✅
    logger.info(`User ${badgeNumber} logged in successfully`);
    return res.status(200).json({
      message: "Login successful",
      user: {
        badgeNumber: userData.badgeNumber,
      },
    });
  } catch (error) {
    logger.error("Error logging in:", error);
    return res.status(500).json({error: error.message});
  }
});

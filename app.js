/*
require("dotenv").config();
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { google } = require("googleapis");

const User = require("./models/user");
const { sendEmail } = require("./utils/sendEmail");
const sgMail = require("@sendgrid/mail");
sgMail.setApiKey(process.env.SENDGRID_API_KEY);
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ===== CONFIG =====
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// ✅ Base URL (local vs production)
const BASE_URL =
  process.env.BASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://modernproperties.co"
    : `http://localhost:${PORT}`);

// ✅ If behind Nginx/Cloudflare etc. (helps secure cookies / IP)
app.set("trust proxy", 1);

const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI // e.g. http://localhost:5000/oauth2/callback OR https://modern-properties.au/oauth2/callback
);

// ===== MONGOOSE CONNECTION =====
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("MongoDB Error:", err));

// ===== VIEW ENGINE & MIDDLEWARES =====
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));


const contactRouter = require("./routes/contact");
//app.use("/contact", authRequired, contactRouter);

// ✅ Contact is public (no auth)
app.use("/contact", contactRouter);
// app.use("/contact", authRequired, contactRouter); // (kept for later)





// ===== AUTH MIDDLEWARE =====
function authRequired(req, res, next) {
// ✅ Contact is public (no auth)
app.use("/contact", contactRouter);
// app.use("/contact", authRequired, contactRouter); // (kept for later)
  const token = req.cookies.token;
  if (!token) return res.redirect("/login?error=Please login first");

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.redirect("/login?error=Session expired. Please login again.");
  }
}

// ===== ROUTES =====

// HOME (Protected)
app.get("/", authRequired, (req, res) => {
  const showLoginToast = req.query.login === "1";
  res.render("partials/index", {
    user: req.user,
    loginToast: showLoginToast,
  });
});

app.get("/about", authRequired, (req, res) => {
  res.render("partials/about", { user: req.user });
});

app.get("/services", authRequired, (req, res) => {
  res.render("partials/services", { user: req.user });
});

app.get("/pricing", (req, res) => {
  res.render("partials/pricing", { user: req.user || null });
});

// REGISTER
app.get("/register", (req, res) => {
  res.render("partials/register", { errors: [], old: {} });
});

app.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const errors = [];
    const old = { username, email };

    if (!username || !email || !password) errors.push("All fields are required.");
    if (password && password.length < 6) errors.push("Password must be at least 6 characters.");

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (email && !emailRegex.test(email)) errors.push("Please enter a valid email.");

    if (errors.length > 0) return res.render("partials/register", { errors, old });

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      errors.push("Email already registered. Please login.");
      return res.render("partials/register", { errors, old });
    }

    await User.create({ username, email, password });

    return res.redirect("/login?success=Registered%20successfully.%20Please%20login.");
  } catch (err) {
    console.log(err);
    return res.render("partials/register", {
      errors: ["Something went wrong, try again."],
      old: req.body,
    });
  }
});

// LOGIN
app.get("/login", (req, res) => {
  const { success, error } = req.query;
  res.render("partials/login", {
    success: success || "",
    errors: error ? [error] : [],
  });
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
console.log("FORGOT DEBUG => req email:", email, "| user:", user ? user.email : "NO USER");
    if (!user || !(await user.comparePassword(password))) {
      return res.render("partials/login", {
        errors: ["Invalid your email or password."],
        success: "",
      });
    }

    const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "1h" });

    // ✅ cookie options (secure in production)
    const cookieOptions = {
      httpOnly: true,
      maxAge: 60 * 60 * 1000,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production", // needs https
    };

    res.cookie("token", token, cookieOptions);

    return res.redirect("/?login=1");
  } catch (err) {
    console.log(err);
    return res.render("partials/login", { errors: ["Something went wrong."], success: "" });
  }
});

app.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/login");
});

// ===== OAUTH ROUTES =====
app.get("/oauth2/authorize", (req, res) => {
  const url = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://mail.google.com/"],
  });
  res.redirect(url);
});

app.get("/oauth2/callback", async (req, res) => {
  try {
    const code = req.query.code;
    const { tokens } = await oAuth2Client.getToken(code);

    res.json({
      message: "Copy refresh_token and paste into .env as GOOGLE_REFRESH_TOKEN",
      tokens,
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("OAuth callback error");
  }
});

// ===== FORGOT PASSWORD =====

app.get("/forgot-password", (req, res) => {
  res.render("partials/forgot-password", {
    success: null,
    error: null
  });
});









app.post("/forgot-password", async (req, res) => {
  try {
    const email = req.body?.email?.trim();
    console.log("✅ FORGOT HIT:", email);
    console.log("✅ FROM_EMAIL:", process.env.EMAIL_FROM);

    if (!email) {
      return res.status(400).render("partials/forgot-password", {
        success: null,
        error: "Email is required",
      });
    }

    const user = await User.findOne({ email });

    // ✅ No user leak
    if (!user) {
      return res.render("partials/forgot-password", {
        success: "If an account exists, we have sent a reset link to your email.",
        error: null,
      });
    }

    // 1) token generate
    const resetToken = crypto.randomBytes(32).toString("hex");

    // 2) token hash store (secure)
    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // 3) save hash + expiry (15 min)
    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    // 4) reset link
    const baseUrl = process.env.BASE_URL || "http://localhost:5000";
    const resetLink = `${baseUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(
      email
    )}`;

    // 5) SendGrid email
    const msg = {
      to: email,
      from: process.env.FROM_EMAIL, // must be verified in SendGrid
      subject: "Reset your password",
      html: `
        <p>Hello,</p>
B        <p>You requested a password reset. Click below:</p>
        <p><a href="${resetLink}">Reset Password</a></p>
        <p>This link expires in 15 minutes.</p>
        <p>If you didn't request this, ignore this email.</p>
      `,
    };
console.log("📩 Sending via SendGrid...");
    await sgMail.send(msg);
console.log("✅ SendGrid success");
    // 6) success
    return res.render("partials/forgot-password", {
      success: "If an account exists, we have sent a reset link to your email.",
      error: null,
    });
  } catch (err) {
console.error("Forgot Password Error:", err);

    // no leak: still show generic success (optional), but better show error in dev
    return res.status(500).render("partials/forgot-password", {
      success: null,
      error: "Something went wrong. Please try again.",
    });
  }
});






app.get("/reset-password", (req, res) => {
  const { token, email } = req.query;

  if (!token || !email) {
    return res.status(400).send("Invalid reset link");
  }

  res.render("partials/reset-password", {
    token,
    email,
    error: null,
    success: null,
    errors: []
  });
});


app.post("/reset-password", async (req, res) => {
  try {
    const { password, confirmPassword } = req.body;
const { token, email } = req.query;

    if (!token || !email) {
      return res.status(400).send("Invalid reset request");
    }

    if (!password || password.length < 6) {
      return res.render("partials/reset-password", {
        token,
        email,
        error: "Password must be at least 6 characters",
        success: null,
        errors: []
      });
    }

    if (password !== confirmPassword) {
      return res.render("partials/reset-password", {
        token,
        email,
        error: "Passwords do not match",
        success: null,
        errors: []
      });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      email,
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.render("partials/reset-password", {
        token,
        email,
        error: "Reset link is invalid or expired",
        success: null,
        errors: []
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
return res.redirect("/login?success=Password%20updated%20successfully");
    res.render("partials/reset-password", {
      token,
      email,
      error: null,
      success: "Password updated successfully. You can now login.",
      errors: []
    });

  } catch (err) {
    console.log("Reset Password Error:", err);
    res.status(500).send("Server error");
  }
});



// ===== SERVER START =====
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`BASE_URL: ${BASE_URL}`);
});

*/








require("dotenv").config();
const express = require("express");
const path = require("path");


const mongoose = require("mongoose");
const dbConnect = require("./utils/db");


const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { google } = require("googleapis");

const User = require("./models/user");
const { sendEmail } = require("./utils/sendEmail");
const sgMail = require("@sendgrid/mail");
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const app = express();

// ===== CONFIG =====
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// ✅ Base URL (local vs production)
const BASE_URL =
  process.env.BASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://modernproperties.co"
    : `http://localhost:${PORT}`);

// ✅ If behind Nginx/Cloudflare etc. (helps secure cookies / IP)
app.set("trust proxy", 1);

const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);









const enquiryRoute = require("./routes/enquiry");





// ===== MONGOOSE CONNECTION =====
// Moved to middleware/route-level for serverless compatibility

// ===== VIEW ENGINE & MIDDLEWARES =====
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// ✅ Ensure DB connection for all requests
app.use(async (req, res, next) => {
  try {
    await dbConnect();
    next();
  } catch (err) {
    console.error("DB Connection Middleware Error:", err);
    res.status(500).send("Database connection error");
  }
});


app.use("/api", enquiryRoute);
















// ===== AI CHAT ROUTE =====
const OpenAI = require("openai");
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(express.json({ limit: "1mb" }));

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body.message || "");

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You are Modern Property's assistant in Australia. Answer politely and professionally. Ask for suburb, service type, and property size when needed."
        },
        { role: "user", content: message }
      ]
    });

    res.json({
      reply: response.output_text || "Sorry, I couldn't reply. Please try again."
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ reply: "Something worng. Please try again later." });
  }
});





































// ===== CONTACT ROUTES (PUBLIC) =====
const contactRouter = require("./routes/contact");

// ✅ Contact is public (no auth)
app.use("/contact", contactRouter);
// app.use("/contact", authRequired, contactRouter); // (kept for later)

// ===== AUTH MIDDLEWARE (KEPT, NOT USED ON PUBLIC PAGES) =====
function authRequired(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.redirect("/login?error=Please login first");

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.redirect("/login?error=Session expired. Please login again.");
  }
}

// ===== ROUTES =====

// ✅ HOME (Public)
app.get("/", (req, res) => {
  const showLoginToast = req.query.login === "1";
  res.render("partials/index", {
    user: null,
    loginToast: showLoginToast,
  });
});

// ✅ Public pages
app.get("/about", (req, res) => {
  res.render("partials/about", { user: null });
});

app.get("/services", (req, res) => {
  res.render("partials/services", { user: null });
});

app.get("/pricing", (req, res) => {
  res.render("partials/pricing", { user: null });
});





app.get("/terms-and-conditions", (req, res) => {
  res.render("partials/terms-and-conditions", { user: null });
});




app.get("/privacy-policy", (req, res) => {
  res.render("partials/privacy-policy", { user: null });
});





app.get("/disclaimer", (req, res) => {
  res.render("partials/disclaimer", { user: null });
});




app.get("/services/one-off-cleaning", (req, res) => {
  res.render("partials/one-off-cleaning", { user: null });
});




app.get('/services/regular-cleaning', (req, res) => {
  res.render('partials/regular-cleaning');
});


app.get('/services/end-off-lease-cleaning', (req, res) => {
  res.render('partials/end-off-lease-cleaning');
});

app.get('/services/aged-care-cleaning', (req, res) => {
  res.render('partials/aged-care-cleaning');
});



app.get('/services/commercial-cleaning-services', (req, res) => {
  res.render('partials/commercial-cleaning-services');
});






app.get('/services/additional-services', (req, res) => {
  res.render('partials/additional-services');
});




app.get('/why-choosing-us', (req, res) => {
  res.render('partials/why-choosing-us');
});



app.get('/our-teams', (req, res) => {
  res.render('partials/our-teams');
});



app.get('/faqs', (req, res) => {
  res.render('partials/faqs');
});





// ===== OAUTH ROUTES (kept as-is) =====
app.get("/oauth2/authorize", (req, res) => {
  const url = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://mail.google.com/"],
  });
  res.redirect(url);
});

app.get("/oauth2/callback", async (req, res) => {
  try {
    const code = req.query.code;
    const { tokens } = await oAuth2Client.getToken(code);

    res.json({
      message: "Copy refresh_token and paste into .env as GOOGLE_REFRESH_TOKEN",
      tokens,
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("OAuth callback error");
  }
});

/* ==========================================================
   ✅ AUTH PAGES HIDDEN (COMMENTED ONLY — NOT DELETED)
   ==========================================================

   NOTE:
   - Login/Register/Forgot/Reset routes exist in code,
     but are commented so they won't show in browser.
   - Future me wapas chahiye ho to uncomment kar dena.
*/

// // REGISTER
// app.get("/register", (req, res) => {
//   res.render("partials/register", { errors: [], old: {} });
// });

// app.post("/register", async (req, res) => {
//   try {
//     const { username, email, password } = req.body;
//     const errors = [];
//     const old = { username, email };

//     if (!username || !email || !password) errors.push("All fields are required.");
//     if (password && password.length < 6) errors.push("Password must be at least 6 characters.");

//     const emailRegex = /^\S+@\S+\.\S+$/;
//     if (email && !emailRegex.test(email)) errors.push("Please enter a valid email.");

//     if (errors.length > 0) return res.render("partials/register", { errors, old });

//     const existingUser = await User.findOne({ email });
//     if (existingUser) {
//       errors.push("Email already registered. Please login.");
//       return res.render("partials/register", { errors, old });
//     }

//     await User.create({ username, email, password });

//     return res.redirect("/login?success=Registered%20successfully.%20Please%20login.");
//   } catch (err) {
//     console.log(err);
//     return res.render("partials/register", {
//       errors: ["Something went wrong, try again."],
//       old: req.body,
//     });
//   }
// });

// // LOGIN
// app.get("/login", (req, res) => {
//   const { success, error } = req.query;
//   res.render("partials/login", {
//     success: success || "",
//     errors: error ? [error] : [],
//   });
// });

// app.post("/login", async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     const user = await User.findOne({ email });
//     console.log("FORGOT DEBUG => req email:", email, "| user:", user ? user.email : "NO USER");

//     if (!user || !(await user.comparePassword(password))) {
//       return res.render("partials/login", {
//         errors: ["Invalid your email or password."],
//         success: "",
//       });
//     }

//     const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "1h" });

//     const cookieOptions = {
//       httpOnly: true,
//       maxAge: 60 * 60 * 1000,
//       sameSite: "lax",
//       secure: process.env.NODE_ENV === "production",
//     };

//     res.cookie("token", token, cookieOptions);

//     return res.redirect("/?login=1");
//   } catch (err) {
//     console.log(err);
//     return res.render("partials/login", { errors: ["Something went wrong."], success: "" });
//   }
// });

// app.get("/logout", (req, res) => {
//   res.clearCookie("token");
//   res.redirect("/login");
// });

// // FORGOT PASSWORD
// app.get("/forgot-password", (req, res) => {
//   res.render("partials/forgot-password", {
//     success: null,
//     error: null
//   });
// });

// app.post("/forgot-password", async (req, res) => {
//   try {
//     const email = req.body?.email?.trim();
//     console.log("✅ FORGOT HIT:", email);
//     console.log("✅ FROM_EMAIL:", process.env.EMAIL_FROM);

//     if (!email) {
//       return res.status(400).render("partials/forgot-password", {
//         success: null,
//         error: "Email is required",
//       });
//     }

//     const user = await User.findOne({ email });

//     if (!user) {
//       return res.render("partials/forgot-password", {
//         success: "If an account exists, we have sent a reset link to your email.",
//         error: null,
//       });
//     }

//     const resetToken = crypto.randomBytes(32).toString("hex");

//     const resetTokenHash = crypto
//       .createHash("sha256")
//       .update(resetToken)
//       .digest("hex");

//     user.resetPasswordToken = resetTokenHash;
//     user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
//     await user.save();

//     const baseUrl = process.env.BASE_URL || "http://localhost:5000";
//     const resetLink = `${baseUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(
//       email
//     )}`;

//     const msg = {
//       to: email,
//       from: process.env.FROM_EMAIL,
//       subject: "Reset your password",
//       html: `
//         <p>Hello,</p>
// B        <p>You requested a password reset. Click below:</p>
//         <p><a href="${resetLink}">Reset Password</a></p>
//         <p>This link expires in 15 minutes.</p>
//         <p>If you didn't request this, ignore this email.</p>
//       `,
//     };
//     console.log("📩 Sending via SendGrid...");
//     await sgMail.send(msg);
//     console.log("✅ SendGrid success");

//     return res.render("partials/forgot-password", {
//       success: "If an account exists, we have sent a reset link to your email.",
//       error: null,
//     });
//   } catch (err) {
//     console.error("Forgot Password Error:", err);
//     return res.status(500).render("partials/forgot-password", {
//       success: null,
//       error: "Something went wrong. Please try again.",
//     });
//   }
// });

// // RESET PASSWORD
// app.get("/reset-password", (req, res) => {
//   const { token, email } = req.query;

//   if (!token || !email) {
//     return res.status(400).send("Invalid reset link");
//   }

//   res.render("partials/reset-password", {
//     token,
//     email,
//     error: null,
//     success: null,
//     errors: []
//   });
// });

// app.post("/reset-password", async (req, res) => {
//   try {
//     const { password, confirmPassword } = req.body;
//     const { token, email } = req.query;

//     if (!token || !email) {
//       return res.status(400).send("Invalid reset request");
//     }

//     if (!password || password.length < 6) {
//       return res.render("partials/reset-password", {
//         token,
//         email,
//         error: "Password must be at least 6 characters",
//         success: null,
//         errors: []
//       });
//     }

//     if (password !== confirmPassword) {
//       return res.render("partials/reset-password", {
//         token,
//         email,
//         error: "Passwords do not match",
//         success: null,
//         errors: []
//       });
//     }

//     const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

//     const user = await User.findOne({
//       email,
//       resetPasswordToken: tokenHash,
//       resetPasswordExpires: { $gt: Date.now() }
//     });

//     if (!user) {
//       return res.render("partials/reset-password", {
//         token,
//         email,
//         error: "Reset link is invalid or expired",
//         success: null,
//         errors: []
//       });
//     }

//     user.password = password;
//     user.resetPasswordToken = undefined;
//     user.resetPasswordExpires = undefined;
//     await user.save();

//     return res.redirect("/login?success=Password%20updated%20successfully");
//   } catch (err) {
//     console.log("Reset Password Error:", err);
//     res.status(500).send("Server error");
//   }
// });


// ===== SERVER START =====
if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`BASE_URL: ${BASE_URL}`);
  });
}

module.exports = app;

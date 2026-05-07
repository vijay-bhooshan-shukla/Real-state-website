const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      minlength: 3,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    // 🔹 FORGOT PASSWORD FIELDS (NEW)
    resetPasswordToken: {
      type: String,
    },
    resetPasswordExpires: {
      type: Date,
    },
  },
  { timestamps: true }
);

// password hash before save (NO next, NO callback)
userSchema.pre("save", async function () {
  // agar password change hi nahi hua to kuch mat karo
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// instance method: compare password
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// 🔹 RESET PASSWORD ke liye helper method
userSchema.methods.setPassword = async function (newPassword) {
  // yahan sirf naya password set kar rahe hain,
  // hash pre("save") hook me ho jayega
  this.password = newPassword;
  await this.save();
};

module.exports = mongoose.model("User", userSchema);

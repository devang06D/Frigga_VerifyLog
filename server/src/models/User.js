import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 80
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email"
      ]
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
      validate: {
        validator: function (value) {
          return Buffer.byteLength(value, "utf8") <= 72;
        },
        message: "Password must not exceed 72 bytes"
      }
    }
  },
  {
    timestamps: true,

    toJSON: {
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 12);
});

// Compare login password with stored hash
userSchema.methods.comparePassword = async function (
  candidatePassword
) {
  if (typeof candidatePassword !== "string") {
    return false;
  }

  if (Buffer.byteLength(candidatePassword, "utf8") > 72) {
    return false;
  }

  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
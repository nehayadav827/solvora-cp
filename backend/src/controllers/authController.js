import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { generateAccessToken, generateRefreshToken } from "../utils/generateToken.js";
import { sendOTPEmail } from "../config/email.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

// Helper — generate a 6-digit OTP
const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

/**
 * @desc    Register — creates unverified account and sends OTP
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide firstName, lastName, email, and password",
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      // If they registered but never verified — resend OTP
      if (!existingUser.isVerified) {
        const otp = generateOTP();
        existingUser.otp = {
          code: otp,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 min
        };
        await existingUser.save({ validateBeforeSave: false });
        await sendOTPEmail(email, existingUser.firstName, otp);

        return res.status(200).json({
          success: true,
          message: "Account exists but not verified. A new OTP has been sent to your email.",
          email: existingUser.email,
          requiresVerification: true,
        });
      }

      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // Generate OTP
    const otp = generateOTP();

    // Create user — unverified
    const user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password,
      isVerified: false,
      otp: {
        code: otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    // Send OTP email
    await sendOTPEmail(email, firstName, otp);

    return res.status(201).json({
      success: true,
      message: "Account created. Please check your email for the OTP.",
      email: user.email,
      requiresVerification: true,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Verify OTP — marks account as verified and logs in
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Account is already verified. Please login.",
      });
    }

    // Check OTP exists
    if (!user.otp?.code || !user.otp?.expiresAt) {
      return res.status(400).json({
        success: false,
        message: "No OTP found. Please request a new one.",
      });
    }

    // Check OTP expired
    if (new Date() > new Date(user.otp.expiresAt)) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // Check OTP matches
    if (user.otp.code !== otp.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP. Please try again.",
      });
    }

    // Mark verified and clear OTP
    user.isVerified = true;
    user.otp        = { code: null, expiresAt: null };
    await user.save({ validateBeforeSave: false });

    // Generate tokens and log them in
    const accessToken  = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    res.cookie("refreshToken", refreshToken, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully! Welcome to CodeArena.",
      accessToken,
      user: {
        id:        user._id,
        firstName: user.firstName,
        lastName:  user.lastName,
        email:     user.email,
        role:      user.role,
      },
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Resend OTP
 * @route   POST /api/auth/resend-otp
 * @access  Public
 */
export const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Account is already verified",
      });
    }

    const otp = generateOTP();

    user.otp = {
      code:      otp,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    };

    await user.save({ validateBeforeSave: false });
    await sendOTPEmail(email, user.firstName, otp);

    return res.status(200).json({
      success: true,
      message: "A new OTP has been sent to your email",
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Login — blocks unverified accounts
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() })
      .select("+password +refreshToken");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Block unverified users from logging in
    if (!user.isVerified) {
      // Send fresh OTP
      const otp = generateOTP();
      user.otp = {
        code:      otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      };
      await user.save({ validateBeforeSave: false });
      await sendOTPEmail(email, user.firstName, otp);

      return res.status(403).json({
        success: false,
        message: "Please verify your email first. A new OTP has been sent.",
        email: user.email,
        requiresVerification: true,
      });
    }

    const accessToken  = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    res.cookie("refreshToken", refreshToken, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      accessToken,
      user: {
        id:        user._id,
        firstName: user.firstName,
        lastName:  user.lastName,
        email:     user.email,
        role:      user.role,
      },
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Keep your existing logout, refresh, getMe exactly as they are
  //Logout Controller
  export const logout = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    const user = await User.findOne({
      refreshToken: token,
    });

    if (user) {
      user.refreshToken = null;
      await user.save();
    }

    res.clearCookie("refreshToken");

    res.status(200).json({
      success: true,
      message: "Logged out",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//getMe Controller
export const getMe = async (req, res) => {
  try {
   const user = await User.findById(req.user.id)
  .select("-password -refreshToken");

    res.status(200).json({
      success: true,
      user,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Refresh Controller
export const refresh = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No refresh token provided",
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_REFRESH_SECRET
      );
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token",
      });
    }

    const user = await User.findById(decoded.id);

    if (
      !user ||
      user.refreshToken !== token
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Refresh token mismatch, please login again",
      });
    }

    const accessToken =
      generateAccessToken(user._id);

    res.status(200).json({
      success: true,
      accessToken,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

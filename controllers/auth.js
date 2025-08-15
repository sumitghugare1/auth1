import crypto from 'crypto';
import User from '../models/User.js';
import { sendEmail } from '../utils/sendEmail.js';

const sendTokenResponse = (user, statusCode, res) => {
    const token = user.getSignedJwtToken();

    res.status(statusCode).json({
        success: true,
        token,
        
    });
};

export const register = async (req, res, next) => {
    const { name, email, password } = req.body;

    try {
        const newUser = await User.create({
            name,
            email,
            password
        });

        sendTokenResponse(newUser, 200, res);
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
       
    }
};

export const login = async (req, res, next) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            error: 'Please provide email and password'
        });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
        return res.status(401).json({
            success: false,
            error: 'Invalid credentials'
        });
    }

    sendTokenResponse(user, 200, res);
};

export const forgotPassword = async (req, res, next) => {
    if (!req.body || !req.body.email) {
        return res.status(400).json({
            success: false,
            error: 'Please provide an email address'
        });
    }

    const user = await User.findOne({
        email: req.body.email
    });
    if (!user) {
        return res.status(404).json({
            success: false,
            error: 'User not found'
        });
    }

    const resetToken = user.getResetPasswordToken();

    await user.save({ validateBeforeSave: false });

    const resetUrl = `${req.protocol}://${req.get('host')}/api/auth/resetpassword/${resetToken}`;

    const message = `You are receiving this email because you (or someone else) has requested the reset of a password. Please make a PUT request to: \n\n ${resetUrl}`;

    try {
        await sendEmail({
            email: user.email,
            subject: 'Password reset token',
            message
        });

        res.status(200).json({
            success: true,
            data: 'Email sent'
        });
    } catch (err) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });

        res.status(500).json({
            success: false,
            error: 'Email could not be sent'
        });
    }
};

export const resetPassword = async (req, res, next) => {
  const resetPasswordToken = crypto
    .createHash('sha256')
    .update(req.params.resetToken)
    .digest('hex');

  console.log('Token from URL:', req.params.resetToken);
  console.log('Hashed token:', resetPasswordToken);

  const user = await User.findOne({
    resetPasswordToken,
    resetPasswordTokenExpire: { $gt: Date.now() }
  });

  console.log('User found:', user);

  if (!user) {
    return res.status(400).json({
      success: false,
      error: 'Invalid reset token'
    });
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  sendTokenResponse(user, 200, res);
}

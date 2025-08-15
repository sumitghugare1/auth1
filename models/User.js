import crypto from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';


const userSchema=new mongoose.Schema({
    name:{
        type:String,
        required:[true,'please addd a name'],
        trim:true,
        unique:true,

    },
    email:{
        type:String,
        required:[true,'please add an email'],
        unique:true,
        lowercase:true,
        match:[/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/,'please add a valid email'],
    },
    password:{
        type:String,
        required:[true,'please add a password of at least 6 characters'],
        minlength:6,
        select:false
    },
    resetPasswordToken:String,
    resetPasswordTokenExpire:Date,
});


userSchema.pre('save', async function(next){
    if(!this.isModified('password')){
        return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.getSignedJwtToken=function(){
    return jwt.sign({id:this._id},process.env.JWT_SECRET,{
        expiresIn:process.env.JWT_EXPIRE
    });
};

userSchema.methods.matchPassword=async function(enteredPassword){
    return await bcrypt.compare(enteredPassword,this.password);
};

userSchema.methods.getResetPasswordToken=function(){    
    const resetToken=crypto.randomBytes(20).toString('hex');

    this.resetPasswordToken=crypto.createHash('sha256').update(resetToken).digest('hex');

    this.resetPasswordTokenExpire=Date.now()+10*60*1000;

    return resetToken;
};

const User=mongoose.model('User',userSchema);

export default User;

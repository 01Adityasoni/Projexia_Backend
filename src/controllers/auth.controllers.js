import {User} from '../models/user.models.js';
import ApiResponse from '../utils/api-response.js';
import ApiError from '../utils/api-errors.js';
import asyncHandler from '../utils/asyncHandler.js';
import {sendEmail, emailVerificationTemplate} from '../utils/mail.js';





const generateAccessAndRefreshTokens = async(userId) => {
    try{
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();
        await user.save({
            validateBeforeSave: false
        });
        return {accessToken, refreshToken};
    }catch(error){
        throw new ApiError(500, 'Failed to generate tokens');
    }
}















const registerUser = asyncHandler(async (req, res) => {
    const {username, email, password , role} = req.body;
    

    const existedUser = await User.findOne({
        $or: [
            {username},
            {email}
        ]
    })
    if(existedUser) {
        throw new ApiError(409, 'Username or email already exists');
    }

   const user = await User.create({
        username,
        email,
        password,
        role,
        isEmailVerified: false
    });


const {unHashedToken , tokenExpiry , hashedToken} = user.generateTemporaryToken();

user.emailVerificationToken = hashedToken;
user.emailVerificationTokenExpiry = tokenExpiry;

await user.save({
    validateBeforeSave: false
});


await sendEmail({
    email: user?.email,
    subject: 'Email Verification',
    mailgenContent: emailVerificationTemplate(
        user.username,
        `${req.protocol}://${req.get('host')}/api/v1/users/verify-email?token=${unHashedToken}`
    )
});


const createdUser = await User.findById(user._id).select('-password -refreshToken -emailVerificationToken -emailVerificationTokenExpiry -forgotPasswordToken -forgotPasswordTokenExpiry');

if(!createdUser){
    throw new ApiError(500, 'Failed to create user');
}

res.status(201).json(new ApiResponse(201, 'User registered successfully', createdUser));

})










const login = asyncHandler(async (req, res) => {
    const {email, password , username} = req.body;

    if(!email || !username) {
        throw new ApiError(400, 'Email or username is required');
    }

   const user =  await User.findOne({email });
    if(!user){
        throw new ApiError(404, 'User not found');
    }

    const isPasswordCorrect = await user.isPasswordValid(password);
    if(!isPasswordCorrect){
        throw new ApiError(401, 'Invalid password');
    }

   const {accessToken , refreshToken} = await generateAccessAndRefreshTokens(user._id);

   const loggedinUser = await User.findById(user._id).select('-password -refreshToken -emailVerificationToken -emailVerificationTokenExpiry -forgotPasswordToken -forgotPasswordTokenExpiry');


   const options = {
    httpOnly: true,
    secure: true,

   }
   return res.status(200).cookie("accessToken" , accessToken , options).cookie("refreshToken" , refreshToken , options).json(new ApiResponse(200, {accessToken, refreshToken, user: loggedinUser}, 'Login successful'));


})


const logout = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, {
        refreshToken: null
    }, {
        returnDocument: 'after',
        runValidators: true
    }); 
    const options = {
        httpOnly: true,
        secure: true,
    }
    return res.status(200).cookie("accessToken" , null , options).clearCookie("accessToken" , options).clearCookie("refreshToken" , options).json(new ApiResponse(200, null, 'Logout successful'));
})



export { registerUser , login , logout };

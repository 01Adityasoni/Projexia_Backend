import {body} from 'express-validator';

const userRegisterValidator = () => {
    return [
        body('username').trim().notEmpty().withMessage('Username is required'),
        body('email').trim().isEmail().withMessage('Valid email is required'),
        body('password').trim().notEmpty().isLength({min: 6}).withMessage('Password must be at least 6 characters long'),
        body('fullName').trim().optional(),
    ]
}




const userLoginValidator = () => {
    return [
        body('email').trim().isEmail().withMessage('Valid email is required'),
        body('password').trim().notEmpty().withMessage('Password is required'),
    ]
}


export {
    userRegisterValidator,
    userLoginValidator
}
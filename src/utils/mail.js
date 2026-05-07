import { text } from 'express';
import mailgen from 'mailgen';
import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
   const mailGenerator = new mailgen({
        theme: 'default',
        product: {
            name: 'Projexia',
            link: 'https://projexia.com',
        },
    })
    
    const emailBody = mailGenerator.generatePlaintext(options.mailgenContent);
    const emailHtml = mailGenerator.generate(options.mailgenContent);

   const transporter = nodemailer.createTransport({
        host: process.env.MAILTRAP_SMTP_HOST,
        port: process.env.MAILTRAP_SMTP_PORT,
        auth: {
            user: process.env.MAILTRAP_SMTP_USER,   
            pass: process.env.MAILTRAP_SMTP_PASS,
        },
    });

    const mail = {
        from: '"Projexia Support" <support@projexia.com>',
        to: options.email,
        subject: options.subject,
        text: emailBody,
        html: emailHtml,
    }

    try{
        await transporter.sendMail(mail);
        console.log(`Email sent to ${options.email}`);
    } catch (error) {
        console.error(`Error sending email to ${options.email}:`, error);   
    }
}


const emailVerificationTemplate = ( userName , verificiationUrl) => {
    return {
        body: {
            name: userName,
            intro: "Welcome to our App! We're excited to have you on board.",
            action:{
                instructions: "To verify your email address, please click the button below:",
                button: {
                    color: '#22BC66', // Optional action button color
                    text: 'Verify Email',
                    link: verificiationUrl
                },
            },
                outro: "Need help , or have Questions? Just reply to this email, we'd love to help."
        
        },
    };
}

const forgotPasswordTemplate = ( userName , passwordResetUrl) => {
    return {
        body: {
            name: userName,
            intro: "We got a request to reset your password.",
            action:{
                instructions: "To reset your password, please click the button below:",
                button: {
                    color: '#2289bc', // Optional action button color
                    text: 'Reset Password',
                    link: passwordResetUrl
                },
            },
                outro: "Need help , or have Questions? Just reply to this email, we'd love to help."
        
        },
    };
}


export { emailVerificationTemplate , forgotPasswordTemplate , sendEmail};
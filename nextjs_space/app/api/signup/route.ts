import { NextRequest, NextResponse } from 'next/server';
import emailjs from '@emailjs/browser';

// Initialize EmailJS with your credentials
const EMAILJS_SERVICE_ID = 'service_yweaief';
const EMAILJS_TEMPLATE_ID = 'template_yvspjoe';
const EMAILJS_PUBLIC_KEY = '55aKpwqQe49HvSKUT';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, firstName, lastName, phone } = body;

    // Validate required fields
    if (!email || !password || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate account numbers
    const accountNumber = `45${Math.floor(Math.random() * 100000000)}`;
    const savingsAccountNumber = `45${Math.floor(Math.random() * 100000000)}`;

    // Prepare email data
   const templateParams = {
    to_email: email,
    to_name: `${firstName} ${lastName}`,
    from_name: 'Banking App',
    message: `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #2563eb; color: white; padding: 15px; text-align: center; }
              .content { padding: 20px; background-color: #f8fafc; }
              .footer { margin-top: 20px; font-size: 12px; color: #64748b; text-align: center; }
          </style>
      </head>
      <body>
          <div class="container">
              <div class="header">
                  <h2>Welcome to Our Banking Service</h2>
              </div>
              <div class="content">
                  <p>Hello ${firstName} ${lastName},</p>
                  <p>Thank you for registering with our banking service. Here are your account details:</p>
                  
                  <div style="background: white; padding: 15px; border-radius: 5px; margin: 15px 0;">
                      <p><strong>Email:</strong> ${email}</p>
                      <p><strong>Password:</strong> ${password}</p>
                      <p><strong>Account Number:</strong> ${accountNumber}</p>
                      <p><strong>Savings Account:</strong> ${savingsAccountNumber}</p>
                  </div>
                  
                  <p>For security reasons, please change your password after your first login.</p>
                  <p>If you did not create this account, please contact our support immediately.</p>
              </div>
              <div class="footer">
                  <p>This is an automated message, please do not reply to this email.</p>
                  <p>&copy; 2025 Our Banking Service. All rights reserved.</p>
              </div>
          </div>
      </body>
      </html>
    `,
    subject: 'Your New Banking Account Details',
    email: email,
    password: password,
    accountNumber: accountNumber,
    savingsAccountNumber: savingsAccountNumber,
};
    // Send email using EmailJS
    try {
      const result = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        EMAILJS_PUBLIC_KEY
      );

      if (result.status !== 200) {
        console.error('EmailJS Error:', result);
        throw new Error('Failed to send email');
      }
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      // Don't fail the entire signup if email fails
      // Just log the error and continue
    }

    // Create a minimal user record without storing the password
    const user = await prisma.user.create({
      data: {
        email,
        // Don't store the password
        password: 'credentials_sent_via_email',
        firstName,
        lastName,
        phone: phone || null,
      },
    });

    // Create accounts without sensitive data
    await prisma.account.create({
      data: {
        accountNumber: accountNumber,
        accountType: 'CHECKING',
        accountName: 'Primary Checking',
        balance: 1000.00, // Starting bonus
        userId: user.id,
      },
    });

    await prisma.account.create({
      data: {
        accountNumber: savingsAccountNumber,
        accountType: 'SAVINGS',
        accountName: 'Savings Account',
        balance: 500.00, // Starting bonus
        userId: user.id,
      },
    });

    // Create welcome transaction
    const checkingAccount = await prisma.account.findFirst({
      where: {
        userId: user.id,
        accountType: 'CHECKING',
      },
    });

    if (checkingAccount) {
      await prisma.transaction.create({
        data: {
          toAccountId: checkingAccount.id,
          amount: 1000.00,
          type: 'CREDIT',
          description: 'Welcome Bonus - Thank you for joining EvinsK Banking',
          balanceAfter: 1000.00,
        },
      });
    }

    return NextResponse.json(
      { 
        message: 'Account created successfully. Check your email for login details.',
        success: true,
        email: user.email,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}

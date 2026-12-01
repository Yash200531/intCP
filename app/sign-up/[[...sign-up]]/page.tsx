'use client';

import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="min-h-screen w-full bg-canvas-parchment px-4 py-20">
      <div className="mx-auto w-full max-w-[400px]">
        <h1 className="text-center text-2xl font-semibold text-ink tracking-tight mb-1">
          Create your account
        </h1>
        <p className="text-center text-sm text-ink-muted-48 mb-8">
          Join the intCP community
        </p>

        <SignUp
          appearance={{
            variables: {
              colorPrimary: '#c2410c',
              colorBackground: '#fffdf8',
              colorForeground: '#2c2620',
              colorMutedForeground: '#8a7d71',
              colorInput: '#fffdf8',
              colorInputForeground: '#2c2620',
              borderRadius: '8px',
            },
            elements: {
              rootBox: 'w-full',
              card: 'shadow-none border border-hairline rounded-lg bg-surface-pearl p-6 w-full',
              headerTitle: 'hidden',
              headerSubtitle: 'hidden',
              socialButtonsBlockButton:
                'border border-hairline rounded-md text-sm font-medium h-10',
              formButtonPrimary:
                'bg-primary hover:bg-primary-focus text-white rounded-md text-sm font-medium h-10',
              formFieldInput:
                'border border-hairline rounded-md text-sm h-10 bg-surface-pearl',
              formFieldLabel: 'text-sm font-medium text-ink',
              footerActionLink: 'text-primary hover:text-primary-focus text-sm',
              dividerLine: 'bg-hairline',
              dividerText: 'text-ink-muted-48 text-xs',
              footer: 'text-sm',
            },
          }}
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
        />
      </div>
    </div>
  );
}

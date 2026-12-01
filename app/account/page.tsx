import { UserProfile } from '@clerk/nextjs';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account — intCP',
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-container px-6 py-12">
      <UserProfile
        appearance={{
          variables: {
            colorPrimary: '#c2410c',
            colorBackground: '#faf7f1',
            colorForeground: '#2c2620',
            colorMutedForeground: '#8a7d71',
            borderRadius: '0.5rem',
            fontFamily: 'var(--font-text)',
          },
          elements: {
            rootBox: 'w-full mx-auto',
            card: 'shadow-none border border-hairline rounded-lg',
            navbar: 'border-r border-hairline',
            navbarButton: 'text-sm',
            headerTitle: 'text-lg font-semibold text-ink',
            formButtonPrimary: 'bg-primary hover:bg-primary-focus text-white rounded-md text-sm',
            formFieldInput: 'border border-hairline rounded-md text-sm',
          },
        }}
        routing="hash"
      />
    </div>
  );
}

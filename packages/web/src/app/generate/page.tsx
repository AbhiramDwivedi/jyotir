import type { Metadata } from 'next';
import { BirthForm } from '../../components/form/birth-form';

export const metadata: Metadata = { title: 'Generate a birth chart' };

export default function GeneratePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold">Your birth details</h1>
        <p className="text-base text-muted-foreground">
          Computed in your browser. Nothing is uploaded or saved.
        </p>
      </header>
      <BirthForm />
    </div>
  );
}

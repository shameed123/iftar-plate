import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="description" content="Find or share a free homemade iftar with a neighbor this Ramazan." />
      <title>Iftar Plate</title>
      <ScrollViewStyleReset />
    </head>
    <body style={{ backgroundColor: '#FAF4EA' }}>{children}</body>
  </html>;
}

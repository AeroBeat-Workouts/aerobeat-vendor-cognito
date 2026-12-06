// Declaration-only official SDK TEST app. No age gate or parent email is sent.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { KidCoreProvider } from '@k-id/core-react';
import { AEROBEAT_KAI_TEST_CORE_PROPS } from './kai-web-declaration.js';

createRoot(document.getElementById('root')).render(
  React.createElement(
    KidCoreProvider,
    AEROBEAT_KAI_TEST_CORE_PROPS,
    React.createElement('p', null, 'AeroBeat Kai TEST configuration'),
  ),
);

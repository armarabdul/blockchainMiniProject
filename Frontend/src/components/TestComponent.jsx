import React from 'react';

const TestComponent = () => {
  console.log('TestComponent rendered');
  
  return (
    <div style={{ padding: '20px', backgroundColor: '#f0f0f0', margin: '20px' }}>
      <h1>Test Component Working!</h1>
      <p>If you can see this, React is working properly.</p>
      <p>Current URL: {window.location.href}</p>
      <p>Current Hash: {window.location.hash}</p>
    </div>
  );
};

export default TestComponent;

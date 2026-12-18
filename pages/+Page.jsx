import React from 'react';
import App from '../src/App.jsx';
import '../src/index.css';
// Maths in posts: without this sheet KaTeX's hidden MathML copy shows as text.
import 'katex/dist/katex.min.css';

export default function Page() {
  return <App />;
}

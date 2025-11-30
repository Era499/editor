import { useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "/vite.svg";
import ChatBox from "../src/TextEditor/textEditor";

function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <ChatBox />
    </div>
  );
}

export default App;

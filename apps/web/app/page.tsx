import Image, { type ImageProps } from "next/image";

import styles from "./page.module.css";
import { Button } from "@/components/ui/button"



export default function Home() {
  return (
    <h1 className="text-3xl font-bold underline">
      Hello world!
      <div>
      <Button>Click me</Button>
    </div>
    </h1>
  );
}

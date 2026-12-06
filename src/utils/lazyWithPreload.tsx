import { type ComponentType, lazy, useState } from "react";

/** Like React.lazy, but renders without suspending once preload() has finished. */
export const lazyWithPreload = <P extends object>(
  load: () => Promise<ComponentType<P>>,
) => {
  let Loaded: ComponentType<P> | undefined;

  const preload = () =>
    load().then((component) => {
      Loaded = component;

      return component;
    });

  const Lazy = lazy(() =>
    preload().then((component) => ({ default: component })),
  );

  // React 19 holds back Suspense content for 300ms, so skip Suspense when the code is already here
  const Component = (props: P) => {
    const [Picked] = useState(() => Loaded ?? Lazy);

    return <Picked {...props} />;
  };

  return { Component, preload };
};

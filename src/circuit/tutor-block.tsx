import * as React from "react"
import type { CourseOptions } from "jim-learn/kit"
import { Skeleton } from "jim-learn/kit/ui"
import { sawArriving } from "./arriving"
import { DESCRIBE_CIRCUIT } from "./describe"

type TutorBlock = NonNullable<NonNullable<CourseOptions["tutor"]>["blocks"]>[string]

// the parser, the layout and the symbols come down with the first circuit an answer draws
const CircuitBlock = React.lazy(() => import("./CircuitBlock"))

/** ```circuit in the tutor's answers. */
export const circuitBlock: TutorBlock = {
  describe: DESCRIBE_CIRCUIT,
  render: function Circuit(props) {
    if (!props.done) sawArriving()
    return (
      <React.Suspense fallback={<Skeleton className="my-3 h-40 w-full" />}>
        <CircuitBlock {...props} />
      </React.Suspense>
    )
  },
}

import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { COMPOSER, COMPOSER_INPUT, COMPOSER_TOOLS } from "./createComposerStyles";

export default function CreateComposerField({ compact, attachments, add, children, ...input }) {
  if (compact) {
    return (
      <>
        {attachments && <div className="mb-2 flex min-w-0 px-1">{attachments}</div>}
        <InputGroup className={cn(COMPOSER, "items-end gap-1 rounded-[1.75rem] p-1.5 lg:p-2")}>
          {add}
          <InputGroupTextarea {...input} rows={1}
            className="field-sizing-content max-h-[min(12rem,30dvh)] min-h-11 min-w-0 px-1 py-2.5 text-base leading-6 placeholder:truncate md:text-base lg:min-h-9 lg:px-2 lg:py-1.5" />
          {children}
        </InputGroup>
      </>
    );
  }

  return (
    <InputGroup className={COMPOSER}>
      {attachments && <InputGroupAddon align="block-start" className="pb-0 pt-2">{attachments}</InputGroupAddon>}
      <InputGroupTextarea {...input} className={COMPOSER_INPUT} />
      <InputGroupAddon align="block-end" className={COMPOSER_TOOLS}>
        {add}
        {children}
      </InputGroupAddon>
    </InputGroup>
  );
}

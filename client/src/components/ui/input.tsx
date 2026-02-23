import { InputHTMLAttributes, forwardRef } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", error, ...props }, ref) => {
    return (
      <div className="w-full">
        <input
          ref={ref}
          className={`
            w-full h-12 px-4 rounded-xl bg-background border-2 
            text-sm text-foreground placeholder:text-muted-foreground
            transition-all duration-200
            ${error 
              ? "border-destructive/50 focus:border-destructive focus:ring-4 focus:ring-destructive/10" 
              : "border-border hover:border-primary/30 focus:border-primary focus:ring-4 focus:ring-primary/10"}
            focus:outline-none
            ${className}
          `}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs font-medium text-destructive">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

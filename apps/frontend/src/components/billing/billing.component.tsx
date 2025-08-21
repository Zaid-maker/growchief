import type { FC } from "react";
import type { Subscription } from "@prisma/client";
import { useCallback, useState } from "react";
import { Button } from "../ui/button";
import dayjs from "dayjs";
import { clsx } from "clsx";
import { useUser } from "@growchief/frontend/utils/store";
import { useFetch } from "@growchief/frontend/utils/use.fetch";
import { OrganizationSelector } from "@growchief/frontend/components/layout/organization.selector.tsx";
import { useBillingRequest } from "@growchief/frontend/requests/billing.request.ts";

interface PricingFeature {
  total: number | string;
  name: string;
  description: string;
}

interface PricingInterval {
  price: number;
  currency: string;
}

export interface PricingPlan {
  identifier: string;
  name: string;
  month: PricingInterval;
  year: PricingInterval;
  features: PricingFeature[];
}

export const BillingComponent: FC = () => {
  const user = useUser();

  return <BillingComponentInner user={user} mutate={user?.mutate!} />;
};

export const BillingComponentInner: FC<{ user: any; mutate: () => void }> = (
  props
) => {
  const data = props.user;
  const subscription = data?.org?.subscription;
  const fetch = useFetch();
  const billing = useBillingRequest();
  const [loading, setLoading] = useState(false);
  const [interval, setInterval] = useState<"month" | "year">(
    subscription?.interval || "month"
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [isErrorDialogOpen, setIsErrorDialogOpen] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{
    plan: string;
    interval: "month" | "year";
  } | null>(null);

  const handleSubscribe = (plan: string, interval: "year" | "month") => {
    if (!subscription && data?.org?.allowTrial) {
      // For trials, proceed directly without confirmation
      checkOut(plan, interval);
    } else {
      // For subscriptions, show confirmation dialog first
      setSelectedPlan({ plan, interval });
      setIsConfirmDialogOpen(true);
    }
  };

  const checkOut = useCallback(
    async (plan: string, interval: "year" | "month") => {
      setLoading(true);
      try {
        const response = await fetch(
          !subscription ? "/billing/checkout" : "/billing/subscription",
          {
            method: "POST",
            body: JSON.stringify({
              plan,
              interval,
            }),
          }
        );

        const sub = await response.json();

        if (sub.errors) {
          setErrors(sub.errors);
          setIsErrorDialogOpen(true);
          setLoading(false);
          return;
        }

        if (!subscription) {
          window.location.href = sub.url;
          return;
        }

        props.mutate();
      } catch (error) {
        console.error("Subscription error:", error);
        setErrors(["An unexpected error occurred. Please try again later."]);
        setIsErrorDialogOpen(true);
      } finally {
        setLoading(false);
      }
    },
    [subscription]
  );

  const { data: pricingData, isLoading } = billing.pricing();
  const allowTrial = data?.org?.allowTrial;

  const formatCurrency = (price: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (isLoading) {
    return null;
  }

  return (
    <div
      className={clsx(
        "w-full",
        !subscription && "flex justify-center items-center flex-1 bg-background"
      )}
    >
      <div
        className={clsx(
          "flex flex-col",
          !subscription && "w-full max-w-[1200px] p-[20px]"
        )}
      >
        {!subscription && (
          <>
            <GrowChiefLogo />
            <OrganizationSelector asOpenSelect={true} />
            <Promotion />
          </>
        )}
        <div className="flex justify-between items-center mb-[20px]">
          <h2 className="text-3xl font-bold tracking-tight text-primary">
            Subscription Plans
          </h2>
          <div className="flex items-center bg-innerBackground border border-background p-[8px] rounded-[8px]">
            <button
              className={clsx(
                "px-[16px] py-[8px] rounded-[8px] text-[14px] font-[600] transition-all",
                interval === "month"
                  ? "bg-btn-primary text-white"
                  : "text-secondary hover:text-primary hover:bg-background"
              )}
              onClick={() => setInterval("month")}
            >
              Monthly
            </button>
            <button
              className={clsx(
                "px-[16px] py-[8px] rounded-[8px] text-[14px] font-[600] transition-all",
                interval === "year"
                  ? "bg-btn-primary text-white"
                  : "text-secondary hover:text-primary hover:bg-background"
              )}
              onClick={() => setInterval("year")}
            >
              Yearly
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px]">
          {pricingData?.map((plan: PricingPlan) => (
            <div
              key={plan.identifier}
              className="flex flex-col h-full rounded-[8px] border border-background bg-innerBackground p-[20px]"
            >
              <div className="mb-[20px]">
                <div className="text-xl font-[600] text-primary">
                  {plan.name}
                </div>
                <div className="mt-[16px]">
                  <span className="text-3xl font-bold text-primary">
                    {interval === "year"
                      ? formatCurrency(
                          plan[interval].price / 12,
                          plan[interval].currency
                        )
                      : formatCurrency(
                          plan[interval].price,
                          plan[interval].currency
                        )}
                  </span>
                  <span className="text-[14px] text-secondary">/month</span>
                  {interval === "year" && (
                    <div className="text-[14px] text-secondary mt-[4px]">
                      charged annually
                    </div>
                  )}
                </div>
              </div>
              <div className="flex-grow">
                <h3 className="text-[14px] font-[600] mb-[16px] text-primary">
                  Features
                </h3>
                <ul className="space-y-[12px]">
                  {plan.features.map(
                    (feature: PricingFeature, index: number) => (
                      <li key={index} className="flex items-start">
                        <svg
                          className="w-5 h-5 text-btn-primary mr-[8px] mt-[2px] flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <div className="flex gap-[8px] items-center flex-1">
                          <span className="text-[14px] text-primary">
                            {feature.name}
                          </span>
                          <div className="flex items-center">
                            <div className="text-[12px] bg-background text-secondary px-[6px] py-[2px] rounded-[4px]">
                              {feature.total}
                            </div>
                          </div>
                        </div>
                      </li>
                    )
                  )}
                </ul>
              </div>
              <div className="pt-[20px]">
                <Button
                  disabled={
                    (data?.org?.subscription?.identifier === plan.identifier &&
                      data?.org?.subscription?.interval === interval) ||
                    loading
                  }
                  className="w-full"
                  onClick={() => handleSubscribe(plan.identifier, interval)}
                >
                  {data?.org?.subscription?.identifier === plan.identifier &&
                  data?.org?.subscription?.interval === interval
                    ? "Current Plan"
                    : allowTrial
                      ? "Start Trial"
                      : "Subscribe"}
                </Button>
              </div>
            </div>
          ))}
        </div>
        {!!subscription && (
          <RenderOptions subscription={subscription} mutate={props.mutate} />
        )}
        <Faq />
      </div>

      <ErrorDialog
        isOpen={isErrorDialogOpen}
        errors={errors}
        onClose={() => {
          setIsErrorDialogOpen(false);
          setErrors([]);
        }}
      />

      <ConfirmSubscriptionDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={() => {
          if (selectedPlan) {
            checkOut(selectedPlan.plan, selectedPlan.interval);
            setIsConfirmDialogOpen(false);
          }
        }}
        planName={
          pricingData?.find((plan) => plan.identifier === selectedPlan?.plan)
            ?.name || ""
        }
        price={
          selectedPlan
            ? formatCurrency(
                pricingData?.find(
                  (plan) => plan.identifier === selectedPlan.plan
                )?.[selectedPlan.interval].price || 0,
                pricingData?.find(
                  (plan) => plan.identifier === selectedPlan.plan
                )?.[selectedPlan.interval].currency || "usd"
              )
            : ""
        }
        interval={selectedPlan?.interval || "month"}
      />
    </div>
  );
};

const RenderOptions: FC<{
  subscription: Subscription;
  mutate: () => void;
}> = (props) => {
  const { subscription, mutate } = props;
  const fetch = useFetch();
  const [isSubscriptionLoading, setIsSubscriptionLoading] = useState(false);
  const [isPortalLoading, setIsPortalLoading] = useState(false);

  const cancelSubscription = useCallback(async (type: "cancel" | "enable") => {
    setIsSubscriptionLoading(true);
    await fetch("/billing/subscription/cancel", {
      method: "PUT",
      body: JSON.stringify({
        type,
      }),
    });
    mutate();
    setIsSubscriptionLoading(false);
  }, []);

  const modifyPaymentMethods = useCallback(async () => {
    setIsPortalLoading(true);
    const { url } = await (await fetch("/billing/portal")).json();
    window.location.href = url;
  }, []);

  // @ts-ignore
  const cancelAtDate = subscription.cancel_at as string;

  return (
    <div className="mt-[32px]">
      <div className="mb-[20px]">
        <h3 className="text-xl font-[600] text-primary">
          Subscription Management
        </h3>
      </div>
      <div>
        <div className="space-y-[16px]">
          {cancelAtDate && (
            <div className="p-[16px] bg-orange-600/20 border border-orange-600/30 text-orange-200 rounded-[8px]">
              <p className="text-[14px]">
                Your subscription is set to cancel on{" "}
                {dayjs(cancelAtDate).format("MMMM D, YYYY")}.
              </p>
            </div>
          )}

          <div className="grid gap-[20px] md:grid-cols-2">
            <div className="rounded-[8px] border border-background bg-innerBackground p-[20px]">
              <div className="mb-[12px]">
                <div className="text-lg font-[600] text-primary">
                  Billing Portal
                </div>
              </div>
              <div className="mb-[16px]">
                <p className="text-[14px]">
                  Access and manage your payment methods, invoices and billing
                  information.
                </p>
              </div>
              <div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={modifyPaymentMethods}
                  disabled={isPortalLoading}
                >
                  {isPortalLoading ? (
                    <div className="flex items-center">
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-primary"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Loading...
                    </div>
                  ) : (
                    "Go to Billing Portal"
                  )}
                </Button>
              </div>
            </div>

            <div className="rounded-[8px] border border-background bg-innerBackground p-[20px]">
              <div className="mb-[12px]">
                <div className="text-lg font-[600] text-primary">
                  Subscription Status
                </div>
              </div>
              <div className="mb-[16px]">
                <p className="text-[14px]">
                  {cancelAtDate
                    ? "You can resume your subscription if you change your mind."
                    : "Cancel your subscription at any time."}
                </p>
              </div>
              <div>
                <Button
                  variant={cancelAtDate ? "default" : "destructive"}
                  className="w-full"
                  onClick={() =>
                    cancelSubscription(cancelAtDate ? "enable" : "cancel")
                  }
                  disabled={isSubscriptionLoading}
                >
                  {isSubscriptionLoading ? (
                    <div className="flex items-center">
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Loading...
                    </div>
                  ) : cancelAtDate ? (
                    "Resume Subscription"
                  ) : (
                    "Cancel Subscription"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const GrowChiefLogo: FC = () => {
  return (
    <div className="flex items-center mb-[24px] justify-center">
      <img src="/logo.svg" alt="Logo" className="w-[60px] mr-[10px]" />
      <span className="text-2xl font-bold text-primary">GrowChief</span>
    </div>
  );
};

export const Promotion: FC = () => {
  return (
    <div className="mb-[40px] p-[24px] bg-innerBackground border border-background rounded-[8px]">
      <div className="grid md:grid-cols-2 gap-[32px] items-center">
        <div className="space-y-[16px]">
          <h3 className="text-2xl font-bold text-primary">
            Supercharge Your Workflow Today
          </h3>
          <p className="text-secondary text-[14px]">
            Join over 1,000+ professionals who trust our platform to streamline
            their daily tasks and boost productivity.
          </p>
          <div className="space-y-[12px]">
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-btn-primary mr-[8px]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-[14px] text-primary">
                Free 7-day trial on all plans
              </span>
            </div>
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-btn-primary mr-[8px]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-[14px] text-primary">
                Cancel anytime, hassle-free
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col space-y-4 items-center md:items-end h-full justify-end">
          <div className="bg-btn-primary hover:bg-btn-primary/90 px-[16px] py-[8px] rounded-[8px] text-white text-[14px] font-[600] transition-all">
            Limited Time Offer
          </div>
        </div>
      </div>
    </div>
  );
};

const Faq: FC = () => {
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>(
    {}
  );

  const toggleItem = (index: number) => {
    setExpandedItems((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const faqItems = [
    {
      question: "How does the 7-day free trial work?",
      answer:
        "All plans come with a 7-day free trial. You can explore all features without any limitations during this period. We'll send you a reminder before your trial ends, and you won't be charged if you cancel before the trial period ends.",
    },
    {
      question: "What happens when I change plans?",
      answer:
        "When upgrading, the new plan benefits take effect immediately. We'll prorate your billing based on the remaining days in your billing cycle. When downgrading, the changes will apply at the start of your next billing cycle.",
    },
    {
      question: "How do I cancel my subscription?",
      answer:
        "You can cancel your subscription anytime from the Subscription Management section. After cancellation, you'll still have access to your plan until the end of your current billing period.",
    },
    {
      question: "What payment methods do you accept?",
      answer:
        "We accept all major credit cards including Visa, Mastercard, and American Express. For annual plans, we also support invoicing for enterprise customers.",
    },
    {
      question: "Is there a difference between monthly and annual billing?",
      answer:
        "Annual billing offers a significant discount compared to monthly billing. The annual amount is charged once per year, providing you with cost savings while ensuring uninterrupted access to all features.",
    },
  ];

  return (
    <div className="mt-[32px]">
      <div className="mb-[20px]">
        <h3 className="text-xl font-[600] text-primary">
          Frequently Asked Questions
        </h3>
      </div>
      <div className="w-full">
        <div className="space-y-[16px] w-full">
          {faqItems.map((item, index) => (
            <div
              key={index}
              className="border border-background rounded-[8px] bg-innerBackground"
            >
              <button
                className="w-full flex justify-between items-center p-[20px] text-left font-[600] text-[16px] text-primary hover:bg-background transition-colors rounded-[8px]"
                onClick={() => toggleItem(index)}
              >
                <div>{item.question}</div>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`transition-transform text-secondary ${expandedItems[index] ? "rotate-180" : ""}`}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              {expandedItems[index] && (
                <div className="px-[20px] pb-[20px] text-[14px] text-secondary">
                  {item.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface ErrorDialogProps {
  isOpen: boolean;
  errors: string[];
  onClose: () => void;
}

const ErrorDialog: FC<ErrorDialogProps> = ({ isOpen, errors, onClose }) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md p-[24px] rounded-[8px] border border-background bg-innerBackground shadow-lg">
        <div className="mb-[20px]">
          <div className="text-xl font-[600] text-primary">
            Subscription Requirements
          </div>
        </div>
        <div className="space-y-[12px] py-[16px]">
          {errors.map((error, index) => (
            <div
              key={index}
              className="p-[12px] border border-red-600/30 bg-red-600/20 rounded-[8px]"
            >
              <div className="text-[14px] text-red-200">{error}</div>
            </div>
          ))}
        </div>
        <div>
          <Button onClick={onClose} className="w-full">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

interface ConfirmSubscriptionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  planName: string;
  price: string;
  interval: "month" | "year";
}

const ConfirmSubscriptionDialog: FC<ConfirmSubscriptionDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  planName,
}) => {
  if (!isOpen) {
    return null;
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md p-[24px] rounded-[8px] border border-background bg-innerBackground shadow-lg relative">
        <div className="mb-[20px]">
          <div className="text-xl font-[600] text-primary">
            Confirm Subscription Change
          </div>
          <button
            onClick={onClose}
            className="absolute right-[20px] top-[20px] rounded-[4px] text-secondary hover:text-primary transition-colors focus:outline-none"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            <span className="sr-only">Close</span>
          </button>
        </div>
        <div className="py-[16px]">
          <p className="mb-[16px] text-[14px] text-secondary">
            Are you sure you want to subscribe to the{" "}
            <strong className="text-primary">{planName}</strong> plan?
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:justify-end gap-[12px]">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>Confirm Subscription</Button>
        </div>
      </div>
    </div>
  );
};

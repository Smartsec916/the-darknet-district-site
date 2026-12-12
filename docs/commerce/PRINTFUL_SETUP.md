# Printful setup checkpoint

## 7 December 2026

Created the manual/API store **The Darknet District API**, store ID `19200536`, through the merchant's authenticated Printful dashboard. The Shopify store ID is `15849122`. The Quick Store ID is `15789542`.

Duplicated the six Shopify-connected designs into saved templates using Printful's Duplicate to templates action. Published those templates to the new API store. The shirts retain Black and sizes S–3XL, including front, back and both sleeve placements. Each sticker retains its three sizes. The towel retains its single 28 × 16 inch variant. Printful generated destination mockups from these designs. Existing storefront images are still preserved in the repository.

| Product | Destination sync product ID | Variants | Saved retail prices |
| --- | --- | ---: | --- |
| Rebellion Edition T-Shirt | 505509821 | 6 | S–XL $28.50, 2XL $30.50, 3XL $32.50 |
| Zen Zephyr T-shirt | 505509525 | 6 | S–XL $28.50, 2XL $30.50, 3XL $32.50 |
| Admin Surveillance Countermeasure T-Shirt | 505509254 | 6 | S–XL $28.50, 2XL $31.00, 3XL $32.50 |
| Holographic Fuck the System Sticker | 505508930 | 3 | 3 inch $5.50, 4 inch $6.00, 5.5 inch $6.00 |
| Holographic QR Code Corpo-Scum Sticker | 505508582 | 3 | 3 inch $5.50, 4 inch $6.00, 5.5 inch $6.00 |
| Milked Authorized Collection Rag | 505507934 | 1 | $13.00 |

Verified destination product pages after saving. The publishing wizard initially retained suggested pricing on Zen and Rebellion despite entered values. Corrected both through the saved-product price editor and read back all six original prices. Destination variants display generated external identifiers and no original SKU. Import must explicitly match the approved destination sync product and size against the existing District product. The automatic exact-SKU match alone will not map these new products. Obtain numerical destination sync variant IDs from the official API before updating catalog mappings.

Current Printful shirt production prices show $27.32 for S–XL, $29.32 for 2XL and $31.32 for 3XL. Sticker costs show $4.16, $4.43 and $4.68. The rag is $9.85. These exceed some recorded Shopify unit costs. At $28.50 and $27.32 production, a single domestic-card purchase leaves about $0.05 before shipping and tax-service fees. Review actual order estimates before launch. The price editor also displays a seasonal $0.40 surcharge for US orders from October 15 through January 17. No Growth plan was enabled.

The original Shopify-connected store already showed **Inactive** and an authorization-reconnect warning on arrival. Its six products were still marked synced. Reconcile that connection while Shopify remains the active public checkout.

## Credential saved and pricing target

Created the private token **District direct commerce** after the owner's explicit instruction, scoped to **The Darknet District API**, with expiry **7 December 2027**. Selected View and manage orders, View store products, View store files, and View and manage store webhooks. Saved its secret directly into `PRINTFUL_TOKEN` in the existing Render service's Environment editor and verified the variable name through the Render connector. Saved `PRINTFUL_STORE_ID=19200536` through the connector. Used Save only, so the credentials take effect on the next deploy. No token value belongs in this document. Keep `COMMERCE_PRODUCTION` disabled during tests.

The owner requested a target of **$1.25 profit per shirt**. Interpret this as contribution after production and standard payment fees, accounting for shipping collected and paid, provider surcharge and payment fees on shipping. Check tax-service charges when estimating actual contribution. Existing retail prices have not yet been changed for this target. Obtain representative destination quotes and the merchant's actual payment fee configuration before finalizing prices. The earlier $0.05 calculation was for one $28.50 shirt, $27.32 production and approximately $1.13 domestic-card processing. It omitted shipping and tax-service effects.

After secure configuration, verify the token's store, read product/variant and print-file mappings, preserve the District handles and variant IDs, obtain shipping/cost estimates, and configure signed v2 webhooks. No manufacturing order was submitted.

## Shirt price release

The owner authorized the price adjustment and deployment. Published the same retail prices to all 18 shirt variants in Shopify and the new Printful API store, then verified them on the public storefront and saved Printful product pages. S–XL are $30.55, 2XL is $32.60, and 3XL is $34.65 for Admin, Zen Zephyr and Rebellion Edition. The staged commerce catalog uses these prices too.

The estimate uses current production costs of $27.32/$29.32/$31.32, a $0.40 seasonal US order surcharge, a domestic-card fee assumption of 2.9% plus $0.30, and payment processing on up to $12.49 shipping when shipping collected equals provider shipping cost. Under those assumptions a single-shirt order contributes approximately $1.28/$1.27/$1.26 before any additional merchant tax, payment method or tax-service fees. More expensive shipping, merchant production tax, discounts, refunds, or different payment fees change the outcome. These are estimated contributions, not a guaranteed net profit per order.

The current website renders prices directly from Shopify, so publishing the catalog changes made the price release live without a Pages or backend rollout. Direct Stripe checkout remains gated while payment credentials, tax configuration and private digital delivery are incomplete. Shopify remains required for existing public checkout and BLACKBOOK delivery. The broader draft PR is separate from the live price update.

## Full-switch preparation after BLACKBOOK removal

The owner requested the full merchandise switch. Stripe is not yet configured: the owner confirmed they need to create a Stripe account. No Stripe keys are present in the Render service names-only audit. The public checkout remains Shopify until the merchant account, test/live credentials, signed webhooks and provider acceptance tests are complete.

Merged current main into the staged migration, retained the Apps page removal in both HTML copies, and explicitly disabled BLACKBOOK in the replacement catalog. Historical download code and records are retained. Seventeen commerce unit tests, four storefront tests, and the direct desktop/mobile browser cart and admin checks passed using fixtures. These are local checks, not a Stripe sandbox payment or a verified Printful order.

# Web5 Lightning Paywall
A Web5-powered publishing app where creators post blog content and lock it behind a Lightning Network paywall. Readers unlock individual posts (or subscribe) with instant, low-fee Bitcoin payments.
In Web5, a user's DID links their identity to their data via Decentralized Web Nodes (DWNs). 

Flow:
- User authenticates with DID (did:ion/did:key).
- Creator publishes a post → Post metadata is stored in the users DWN,
- Reader requests locked content → App issues a lightning invoice.
- Lightning node settles invoice → webhook updates Payment + grants access.
- Frontend fetches decrypted content with proof of payment.


## Example Usage

### Sending a payment through the Lightning Network

https://github.com/user-attachments/assets/b8e1d6e1-6cc2-434b-a81d-bde39d92c0eb




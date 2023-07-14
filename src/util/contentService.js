import {
  audioSchema,
  contentSchema,
  displayImageSchema,
  metadataSchema,
  paywallSchema,
  protocolUri,
  subscriptionSchema,
} from "../schemas/paywallProtocol.js";
import { web5, userDid, flattenRecord, queryRecords } from "./dwnService.js";
import { getProfileFromWebNode } from "./profileService.js";

const read = await web5.dwn.records.query({
  from: "did:ion:EiB_KBNXw2lmlJQx-sdMuQuVtdiw8-_N2NMwsKiSp79zpA:eyJkZWx0YSI6eyJwYXRjaGVzIjpbeyJhY3Rpb24iOiJyZXBsYWNlIiwiZG9jdW1lbnQiOnsicHVibGljS2V5cyI6W3siaWQiOiJhdXRoeiIsInB1YmxpY0tleUp3ayI6eyJjcnYiOiJzZWNwMjU2azEiLCJrdHkiOiJFQyIsIngiOiJVbk15SE1rRlRNRWlNdFphWE1MYVZqeG1pUHk1NmszdDJaWGZXaXp5a2ZBIiwieSI6IjRzTGVzODNUWWk1VzJhSTNVMS1qazMyeldWbFBzU0dmTnN1UEMxaFNCTWsifSwicHVycG9zZXMiOlsiYXV0aGVudGljYXRpb24iXSwidHlwZSI6Ikpzb25XZWJLZXkyMDIwIn0seyJpZCI6ImVuYyIsInB1YmxpY0tleUp3ayI6eyJjcnYiOiJzZWNwMjU2azEiLCJrdHkiOiJFQyIsIngiOiJmd0dsR1A2ZTNnM181SHpPSWlGNGtWOTBNREktUk10aTJxZ05GSnNFOFI4IiwieSI6InZETTVHQXBZRkM5NmxJdVhQVk1XQW1vQnA2TlJ2eXZRX1poZXpVU0pLMjgifSwicHVycG9zZXMiOlsia2V5QWdyZWVtZW50Il0sInR5cGUiOiJKc29uV2ViS2V5MjAyMCJ9XSwic2VydmljZXMiOlt7ImlkIjoiZHduIiwic2VydmljZUVuZHBvaW50Ijp7Im1lc3NhZ2VBdXRob3JpemF0aW9uS2V5cyI6WyIjYXV0aHoiXSwibm9kZXMiOlsiaHR0cHM6Ly9kd24udGJkZGV2Lm9yZy9kd24zIiwiaHR0cHM6Ly9kd24udGJkZGV2Lm9yZy9kd24yIl0sInJlY29yZEVuY3J5cHRpb25LZXlzIjpbIiNlbmMiXX0sInR5cGUiOiJEZWNlbnRyYWxpemVkV2ViTm9kZSJ9XX19XSwidXBkYXRlQ29tbWl0bWVudCI6IkVpQVdtc3ZqNlZNLWNPMWtaY01VYWN2cng3OFJhamNnOFFMY1VOeC1nVGFxZGcifSwic3VmZml4RGF0YSI6eyJkZWx0YUhhc2giOiJFaUN5WVRkS2s4NjV6bFhLQnVxUXBwMy1jZWtFbF90ak1SbEo0Z29FU0xvTjBBIiwicmVjb3ZlcnlDb21taXRtZW50IjoiRWlELU5jaFM3YjVCMTk2UXFwV3FpclVzdmplLWJ3b0hjNVRaV2hjcE12MDBEUSJ9fQ",
  message: {
    filter: {
      protocol: protocolUri,
      schema: displayImageSchema,
      //recordId: "bafyreibs2zeepeqf2klcjzn4y2liyxin6hpcutzntku3zg6ppsfrklnh24",
    },
  },
});

console.log("HEY LOOK AT THIS : ", read);

export async function publishContentToWebNode({
  title,
  description,
  body,
  audio,
  paywall,
}) {
  if (!body && !audio) throw new Error("body or audio are required");

  const timestamp = Date.now();
  const type = audio ? "audio" : "text";

  // create the content record
  const { record: contentRecord, status: contentStatus } =
    await web5.dwn.records.create({
      data: {
        title,
        description,
        body,
        timestamp,
        type,
        did: userDid,
      },
      message: {
        published: true,
        schema: contentSchema,
        protocol: protocolUri,
        protocolPath: "content",
        dataFormat: "application/json",
      },
    });

  console.log("content record: ", contentRecord, contentStatus);
  if (contentStatus.code !== 202) {
    console.log(
      "Error creating content record, contentStatus: ",
      contentStatus.code
    );
    return false;
  } else {
    const { status: contentSendStatus } = await contentRecord.send(userDid);
    console.log("content send status: ", contentSendStatus);
  }

  // create the metadata record
  const { record: metadataRecord, status: metadataStatus } =
    await web5.dwn.records.create({
      data: {
        title,
        description,
        timestamp,
        type,
        did: userDid,
      },
      message: {
        published: true,
        contextId: contentRecord.id,
        parentId: contentRecord.id,
        schema: metadataSchema,
        protocol: protocolUri,
        protocolPath: "content/metadata",
        dataFormat: "application/json",
      },
    });

  console.log("metadata record: ", metadataRecord, metadataStatus);

  if (metadataStatus.code !== 202) {
    console.log(
      "Error creating metadata record, metadataStatus: ",
      metadataStatus.code
    );
    return false;
  } else {
    const { status: metadataSendStatus } = await metadataRecord.send(userDid);
    console.log("metadata send status: ", metadataSendStatus);
  }

  const profile = await getProfileFromWebNode();

  if (paywall) {
    // create the paywall record
    const { record: paywallRecord, status: paywallStatus } =
      await web5.dwn.records.create({
        data: {
          satsAmount: paywall.satsAmount,
          lightningAddress:
            paywall.lightningAddress ?? profile?.lightningAddress,
          did: userDid,
        },
        message: {
          published: true,
          contextId: contentRecord.id,
          parentId: contentRecord.id,
          schema: paywallSchema,
          protocol: protocolUri,
          protocolPath: "content/paywall",
          dataFormat: "application/json",
        },
      });

    console.log("paywall record: ", paywallRecord, paywallStatus);

    if (paywallStatus.code !== 202) {
      console.log(
        "Error creating paywall record, paywallStatus: ",
        paywallStatus
      );
      return false;
    } else {
      const { status: paywallSendStatus } = await paywallRecord.send(userDid);
      console.log("paywall send status: ", paywallSendStatus);
    }
  }

  if (audio) {
    // create the audio record
    const { record: audioRecord, status: audioStatus } =
      await web5.dwn.records.create({
        data: audio,
        message: {
          published: true,
          contextId: contentRecord.id,
          parentId: contentRecord.id,
          schema: audioSchema,
          protocol: protocolUri,
          protocolPath: "content/audio",
          dataFormat: "audio/mp3",
        },
      });

    console.log("audio record: ", audioRecord, audioStatus);

    if (audioStatus.code !== 202) {
      console.log("Error creating audio record, audioStatus: ", audioStatus);
      return false;
    } else {
      const { status: audioSendStatus } = await audioRecord.send(userDid);
      console.log("audio send status: ", audioSendStatus);
    }
  }

  return true;
}

export async function getAllContentMetadataFromWebNode(authorDid) {
  const records = await queryRecords({
    schema: metadataSchema,
    from: authorDid,
  });

  if (!records) return null;

  return await Promise.all(
    records?.map(async (rec) => {
      const paywallRecord = await queryRecords({
        schema: paywallSchema,
        parentId: rec.parentId,
        from: authorDid,
      });
      console.log("paywallRecord: ", paywallRecord);
      return {
        ...(await flattenRecord(rec)),
        paywall: await flattenRecord(paywallRecord?.at(0)),
      };
    })
  );
}

async function getContentMetadataRecord({ contentId, authorDid }) {
  const records = await queryRecords({
    from: authorDid,
    schema: metadataSchema,
    parentId: contentId,
  });

  const record = records?.at(0);
  if (!record) {
    console.log("No metadata record found for contentId: ", contentId);
    return null;
  }

  return record;
}

export async function getContentMetadataFromWebNode({ contentId, authorDid }) {
  const record = await getContentMetadataRecord({ contentId, authorDid });
  if (!record) return null;

  const paywallRecord = await getPaywallRecord({ contentId, authorDid });

  return {
    ...(await flattenRecord(record)),
    paywall: paywallRecord,
  };
}

async function getPaywallRecord({ contentId, authorDid }) {
  const paywallRecord = await queryRecords({
    schema: paywallSchema,
    parentId: contentId,
    from: authorDid,
  });
  return await flattenRecord(paywallRecord?.at(0));
}

async function getContentRecord({ contentId, authorDid }) {
  var request = {
    message: {
      recordId: contentId,
    },
  };

  console.log("content record request: ", authorDid);

  if (authorDid && authorDid !== userDid) {
    request.from = authorDid;
  }

  console.log("request: ", request);

  const { record: contentRecord, status: contentStatus } =
    await web5.dwn.records.read(request);

  if (contentStatus.code !== 200) {
    console.log(
      "Error reading content record, contentStatus: ",
      contentRecord,
      contentStatus
    );
    return null;
  }

  return contentRecord;
}

async function getAudioRecord({ contentId, authorDid }) {
  const records = await queryRecords({
    schema: audioSchema,
    parentId: contentId,
    from: authorDid,
  });

  console.log("audio records: ", records);

  const record = records?.at(0);
  if (!record) {
    console.log("No audio record found for contentId: ", contentId);
    return null;
  }

  return record;
}

export async function getContentFromWebNodeIfPaid({ contentId, authorDid }) {
  // Read the content record
  if (!contentId) {
    console.log("contentId is required");
    return null;
  }
  if (!authorDid) {
    console.log("authorDid is required");
    return null;
  }

  if (authorDid !== userDid) {
    const paywall = await getPaywallRecord({ contentId, authorDid });

    if (paywall) {
      const subscriptionRecord = await getSubscriptionRecord(contentId);
      console.log("subscriptionRecord: ", subscriptionRecord);
      if (!subscriptionRecord) return null;
    }
  }

  const contentRecord = await getContentRecord({ contentId, authorDid });
  if (!contentRecord) return null;

  // get the audio record
  const audioRecord = await getAudioRecord({ contentId, authorDid });

  return {
    ...(await flattenRecord(contentRecord)),
    audio: await audioRecord.data?.blob(),
  };
}

export async function registerSubscriptionInWebNode({
  contentId,
  metadataId,
  authorDid,
  invoice,
}) {
  if (!invoice?.paymentRequest)
    throw new Error("Invoice paymentRequest is required");
  if (!invoice?.paymentHash) throw new Error("Invoice paymentHash is required");

  var { record, status } = await web5.dwn.records.create({
    data: {
      paymentRequest: invoice.paymentRequest,
      preimage: invoice.preimage,
      paymentHash: invoice.paymentHash,
      contentOwnerDid: authorDid,
      contentId: contentId,
    },
    message: {
      protocol: protocolUri,
      protocolPath: "subscription",
      recipient: userDid,
      schema: subscriptionSchema,
    },
  });
  console.log("register subscription status: ", record, status);

  if (status.code !== 202) {
    console.log("Error creating subscription record, status: ", status);
    return;
  }

  const { status: sendToUserStatus } = await record.send(userDid);
  console.log("sendToUserStatus: ", sendToUserStatus);

  return status;
}

async function getSubscriptionRecord(contentId) {
  const records = await queryRecords({
    schema: subscriptionSchema,
  });

  if (!records) return null;

  return (await Promise.all(records.map((r) => flattenRecord(r))))
    ?.filter((r) => r.contentId === contentId)
    ?.at(0);
}

export async function deleteContentFromWebNode(contentId) {
  if (!contentId) {
    console.log("contentId is required");
    return;
  }

  const metadataRecord = await getContentMetadataRecord({ contentId });
  if (!metadataRecord) {
    console.log("No metadata found for contentId: ", contentId);
    return;
  }
  metadataRecord.delete();

  const audioRecord = await getAudioRecord({ contentId });
  if (audioRecord) audioRecord.delete();

  const { record, status } = await web5.dwn.records.read({
    message: {
      recordId: contentId,
    },
  });

  if (status.code !== 200) {
    console.log("Error reading content record, status: ", record, status);
    return;
  }

  const { status: deleteStatus } = await record.delete();
  console.log("delete content status: ", deleteStatus);
}

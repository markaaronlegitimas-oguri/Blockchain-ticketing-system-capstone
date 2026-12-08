import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

// ticket status numbers: 0 Unsold, 1 Sold, 2 Used, 3 Cancelled, 4 Refunded
describe("EventTicket: a cancelled seat is put back on sale", function () {
  const price = ethers.parseEther("0.01");

  async function setup() {
    const [organizer, alice, bob] = await ethers.getSigners();
    const eventEnd = Math.floor(Date.now() / 1000) + 365 * 24 * 3600;
    const c = await ethers.deployContract("EventTicket", [
      "Test Event", 100, eventEnd, price, ethers.parseEther("0.02"), ethers.parseEther("0.03"),
    ]);
    await c.issueTickets(0, 3); // 3 General seats: ticket ids 0, 1, 2
    return { c, organizer, alice, bob };
  }

  it("lets another buyer buy a seat after its owner cancelled it", async function () {
    const { c, alice, bob } = await setup();
    await c.connect(alice).purchaseTicket(0, { value: price });
    await c.connect(alice).cancelTicket(0);

    let t = await c.getTicket(0);
    expect(t.status).to.equal(3n); // Cancelled
    expect(t.owner).to.equal(ethers.ZeroAddress);
    expect(await c.heldFunds()).to.equal(0n);
    expect((await c.getTicketsOwnedBy(alice.address)).length).to.equal(0);

    await c.connect(bob).purchaseTicket(0, { value: price });
    t = await c.getTicket(0);
    expect(t.status).to.equal(1n); // Sold again
    expect(t.owner).to.equal(bob.address);
    expect(await c.heldFunds()).to.equal(price);
    expect((await c.getTicketsOwnedBy(bob.address)).map(Number)).to.deep.equal([0]);
  });

  it("lets the same person buy the seat again", async function () {
    const { c, alice } = await setup();
    await c.connect(alice).purchaseTicket(1, { value: price });
    await c.connect(alice).cancelTicket(1);
    await c.connect(alice).purchaseTicket(1, { value: price });
    expect((await c.getTicket(1)).owner).to.equal(alice.address);
    expect((await c.getTicketsOwnedBy(alice.address)).map(Number)).to.deep.equal([1]);
  });

  it("refunds the owner when the ticket is cancelled", async function () {
    const { c, alice } = await setup();
    await c.connect(alice).purchaseTicket(2, { value: price });
    await expect(c.connect(alice).cancelTicket(2)).to.changeEtherBalance(ethers, alice, price);
  });

  it("still blocks a seat that is sold or used", async function () {
    const { c, alice, bob } = await setup();
    await c.connect(alice).purchaseTicket(0, { value: price });
    await expect(c.connect(bob).purchaseTicket(0, { value: price }))
      .to.be.revertedWith("Ticket is not available for purchase");
    await c.validateTicket(0); // organizer checks the ticket in -> Used
    await expect(c.connect(bob).purchaseTicket(0, { value: price }))
      .to.be.revertedWith("Ticket is not available for purchase");
  });

  it("does not let the old owner use or move a cancelled ticket", async function () {
    const { c, alice, bob } = await setup();
    await c.connect(alice).purchaseTicket(0, { value: price });
    await c.connect(alice).cancelTicket(0);
    await expect(c.connect(alice).transferTicket(0, bob.address)).to.be.revert(ethers);
    await expect(c.connect(alice).cancelTicket(0)).to.be.revert(ethers);
    await expect(c.validateTicket(0)).to.be.revert(ethers);
  });
});
